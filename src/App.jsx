import React, { Suspense, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Clock,
  ExternalLink,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  OperationType,
  apiFetch,
  auth,
  getStandaloneBrowserUrl,
  handleFirestoreError,
  isEmbeddedPreview,
  loadFirestore,
  signInWithGoogle,
  signOutUser,
} from './firebase.js';
import PlayView from './components/PlayView.jsx';
import BombFabOverlay from './components/BombFabOverlay.jsx';
import NewYearFireworksSalute from './components/NewYearFireworksSalute.jsx';
import { GARAGE_AVATARS, getAvatarById } from './data/garage.js';
import { getDisplayDomain } from './config/brand.js';
import { GarageVehicleSvg, VoltinhaLogoMark } from './components/VoltinhaArt.jsx';
import {
  clearCachedUserRuns,
  clearSyncedGuestRuns,
  getPersistentGuestId,
  loadAuthSessionHint,
  loadGameMode,
  loadGuestRuns,
  loadLocalCompletedRun,
  loadVisualTheme,
  saveAuthSessionHint,
  saveCachedUserRun,
  saveGameMode,
  saveVisualTheme,
} from './utils/guestStorage.js';
import { initGA4, sendTelemetryPing, trackPageView } from './utils/analytics.js';
import { updateFaviconForTheme } from './utils/favicon.js';

const LeaguesView = React.lazy(() => import('./components/LeaguesView.jsx'));
const LiveRoomView = React.lazy(() => import('./components/LiveRoomView.jsx'));
const BombPartyView = React.lazy(() => import('./components/BombPartyView.jsx'));
const GarageModal = React.lazy(() => import('./components/GarageModal.jsx'));
const LegalPages = React.lazy(() => import('./components/LegalPages.jsx'));
const ArchiveView = React.lazy(() =>
  import('./components/ArchiveAndGuideView.jsx').then((m) => ({ default: m.ArchiveView }))
);
const MoreView = React.lazy(() =>
  import('./components/ArchiveAndGuideView.jsx').then((m) => ({ default: m.MoreView }))
);

function readBootstrap() {
  if (typeof window === 'undefined') return null;
  const b = window.__VOLTINHA_BOOTSTRAP__;
  return b && typeof b === 'object' ? b : null;
}

function pickBootstrappedJourney(bootstrap, mode) {
  if (!bootstrap) return null;
  return mode === 'sub15'
    ? bootstrap.sub15Journey || bootstrap.classicJourney || null
    : bootstrap.classicJourney || null;
}

const INITIAL_AUTH_HINT = loadAuthSessionHint();

export default function App() {
  const bootstrapRef = useRef(readBootstrap());
  const todayReqGenRef = useRef(0);
  const archiveLoadedRef = useRef(false);
  const archiveInFlightRef = useRef(false);
  const fetchedPublicTodayOnMountRef = useRef(false);

  const [tab, setTab] = useState('today'); // 'today' | 'archive' | 'leagues' | 'live' | 'more' | 'privacy' | 'terms' | 'contact'
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [visualTheme, setVisualTheme] = useState(loadVisualTheme);
  const [gameMode, setGameMode] = useState(loadGameMode); // 'classic' | 'sub15'
  const [guestSyncNotice, setGuestSyncNotice] = useState('');
  const [profile, setProfile] = useState({
    textSize: 'standard',
    timerEnabled: true,
    soundEnabled: true,
  });
  const [myRunsCount, setMyRunsCount] = useState(0);
  const [appConfig, setAppConfig] = useState(() => bootstrapRef.current?.appConfig || {});

  // Journey state (synchronously hydrated from HTML bootstrap + local completed run cache when present)
  const [todayJourney, setTodayJourney] = useState(() =>
    pickBootstrappedJourney(bootstrapRef.current, gameMode)
  );
  const todayJourneyRef = useRef(todayJourney);
  todayJourneyRef.current = todayJourney;

  const [todayRun, setTodayRun] = useState(() =>
    loadLocalCompletedRun(todayJourney?.id, { allowUserCache: INITIAL_AUTH_HINT })
  );
  const [todayRunChecked, setTodayRunChecked] = useState(!INITIAL_AUTH_HINT);
  const [msUntilMidnight, setMsUntilMidnight] = useState(
    () => bootstrapRef.current?.msUntilMidnight ?? null
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [approvedAppeals, setApprovedAppeals] = useState([]);
  const [nudges, setNudges] = useState([]);
  const [garage, setGarage] = useState({ avatarId: 'classic', unlockedAvatars: ['classic'], trophies: {} });
  const [garageModalOpen, setGarageModalOpen] = useState(false);
  const [archiveList, setArchiveList] = useState([]);

  // Playing an archive journey
  const [activeArchiveJourney, setActiveArchiveJourney] = useState(null);
  const [activeArchiveRun, setActiveArchiveRun] = useState(null);

  // Auth popup fallback banner
  const [authPopupError, setAuthPopupError] = useState('');
  const [initialLeagueCode, setInitialLeagueCode] = useState('');
  const [initialBombCode, setInitialBombCode] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [archiveFilterReq, setArchiveFilterReq] = useState({ filter: 'all', seq: 0 });
  const [moreSectionReq, setMoreSectionReq] = useState({ section: 'guide', seq: 0 });
  const [soundMutedLocal, setSoundMutedLocal] = useState(() => {
    try {
      return localStorage.getItem('voltinha_sound_muted_v1') === '1';
    } catch {
      return false;
    }
  });
  const [isPlayingDaily, setIsPlayingDaily] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [challengeNotice, setChallengeNotice] = useState('');
  const [banterChallenge, setBanterChallenge] = useState(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    try {
      setSoundMutedLocal(localStorage.getItem('voltinha_sound_muted_v1') === '1');
    } catch {}
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const active = visualTheme || 'board';
    document.documentElement.setAttribute('data-theme', active);
    saveVisualTheme(active);
    updateFaviconForTheme(active);
  }, [visualTheme]);

  // Initialize Google Analytics 4 whenever a Measurement ID is configured
  useEffect(() => {
    if (appConfig?.ga4MeasurementId) {
      initGA4(appConfig.ga4MeasurementId);
    }
  }, [appConfig?.ga4MeasurementId]);

  // Track active tab + 90-second live presence heartbeat (while tab is visible)
  useEffect(() => {
    const activeMode =
      tab === 'today' && activeArchiveJourney?.id === 'natal-01'
        ? 'natal'
        : tab === 'today' && activeArchiveJourney?.id === 'praias-01'
          ? 'praias'
          : tab === 'today' && activeArchiveJourney?.id === 'vinhos-01'
            ? 'vinhos'
            : tab === 'today' && (activeArchiveJourney?.isSub15 || (!activeArchiveJourney && gameMode === 'sub15'))
              ? 'sub15'
              : tab === 'today' && activeArchiveJourney
                ? 'archive'
                : tab === 'my_leagues'
                  ? 'leagues'
                  : tab;
    trackPageView(activeMode);
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendTelemetryPing({ mode: activeMode });
      }
    }, 90000);
    return () => clearInterval(iv);
  }, [tab, activeArchiveJourney?.id, gameMode, user?.uid]);

  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if (path === '/privacidade') setTab('privacy');
    else if (path === '/termos') setTab('terms');
    else if (path === '/contacto' || path === '/contato') setTab('contact');

    const params = new URLSearchParams(window.location.search);
    const liga = params.get('liga');
    if (liga) {
      setInitialLeagueCode(liga.toUpperCase());
      setTab('my_leagues');
    }

    const grupo = params.get('grupo');
    if (grupo) {
      setTab('family');
    }

    if (params.has('bomba')) {
      const rawBomb = String(params.get('bomba') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (rawBomb && rawBomb !== 'NOVO' && rawBomb !== '1' && rawBomb !== 'TRUE') {
        setInitialBombCode(rawBomb);
      } else {
        setInitialBombCode('');
      }
      setTab('family');
    }

    const desafio = params.get('desafio');
    if (desafio) {
      const cleanCode = desafio.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanCode) {
        apiFetch(`/api/challenges/${cleanCode}`)
          .then((res) => {
            if (res?.challenge) {
              setActiveChallenge(res.challenge);
              setTab('today');
            }
          })
          .catch((err) => {
            setChallengeNotice(err.message || 'Não foi possível encontrar este desafio.');
          });
      }
    } else {
      const kmRaw = Number(params.get('km'));
      if (Number.isFinite(kmRaw) && kmRaw > 0 && kmRaw <= 700) {
        const vsRaw = String(params.get('vs') || '').trim().slice(0, 24);
        const jRaw = Number(params.get('j') || 0);
        setBanterChallenge({
          challengerName: vsRaw || '',
          totalKm: Math.round(kmRaw),
          journeyNumber: Number.isFinite(jRaw) && jRaw > 0 ? Math.round(jRaw) : null,
        });
      }
    }
  }, []);

  // If the incoming 1v1 challenge targets an archive journey (not today's), open that exact journey automatically
  useEffect(() => {
    if (!activeChallenge || !todayJourney) return;
    if (activeChallenge.journeyId === todayJourney.id) return;
    if (activeArchiveJourney?.id === activeChallenge.journeyId) return;

    apiFetch(`/api/journeys/${activeChallenge.journeyId}/play?challenge=${encodeURIComponent(activeChallenge.code)}`)
      .then((data) => {
        setActiveArchiveJourney(data.journey);
        setActiveArchiveRun(data.existingRun || null);
      })
      .catch(() => {});
  }, [activeChallenge?.code, activeChallenge?.journeyId, todayJourney?.id, activeArchiveJourney?.id]);

  function dismissChallenge() {
    setActiveChallenge(null);
    setChallengeNotice('');
    if (window.location.search.includes('desafio=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  function navigateTab(nextTab) {
    setTab(nextTab);
    const pathMap = {
      privacy: '/privacidade',
      terms: '/termos',
      contact: '/contato',
    };
    const nextPath = pathMap[nextTab] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.replaceState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', profile?.textSize || 'standard');
  }, [profile?.textSize]);

  async function fetchTodayJourney(modeOverride) {
    const reqGen = ++todayReqGenRef.current;
    try {
      const activeMode = modeOverride || gameMode || 'classic';
      const todayUrl = activeMode === 'sub15' ? '/api/journeys/today?mode=sub15' : '/api/journeys/today';
      const todayRes = await apiFetch(todayUrl);
      if (reqGen !== todayReqGenRef.current) return;
      const j = todayRes.journey;
      setTodayJourney(j);
      if (todayRes.existingRun) {
        saveCachedUserRun(j?.id, todayRes.existingRun, auth.currentUser?.uid || '');
        setTodayRun(todayRes.existingRun);
      } else if (!auth.currentUser) {
        setTodayRun(loadLocalCompletedRun(j?.id, { allowUserCache: false }));
      } else {
        setTodayRun(null);
      }
      setMsUntilMidnight(todayRes.msUntilLisbonMidnight ?? null);
      setIsAdmin(Boolean(todayRes.isAdmin));
      setApprovedAppeals(todayRes.newlyApprovedAppeals || []);
    } catch (err) {
      console.error('Failed loading Voltinha today journey:', err);
    } finally {
      if (reqGen === todayReqGenRef.current) {
        setTodayRunChecked(true);
      }
    }
  }

  function fetchSecondaryData({ includeConfig = false, activeUser } = {}) {
    const currentUser = activeUser !== undefined ? activeUser : auth.currentUser;
    const guestId = getPersistentGuestId();
    const inboxUrl = currentUser
      ? '/api/nudges/inbox'
      : `/api/nudges/inbox?guestId=${encodeURIComponent(guestId)}`;
    const garageUrl = currentUser
      ? '/api/garage/me'
      : `/api/garage/me?guestId=${encodeURIComponent(guestId)}`;

    if (includeConfig) {
      apiFetch('/api/config')
        .then((cfgRes) => {
          if (cfgRes && typeof cfgRes === 'object') setAppConfig(cfgRes);
        })
        .catch(() => {});
    }

    apiFetch(inboxUrl)
      .then((nudgeRes) => {
        setNudges(Array.isArray(nudgeRes?.nudges) ? nudgeRes.nudges : []);
      })
      .catch(() => {});

    apiFetch(garageUrl)
      .then((garageRes) => {
        if (garageRes && garageRes.avatarId) {
          setGarage(garageRes);
        }
      })
      .catch(() => {});
  }

  async function fetchArchiveList() {
    if (archiveInFlightRef.current) return;
    archiveInFlightRef.current = true;
    try {
      const listRes = await apiFetch('/api/journeys');
      setArchiveList(listRes.journeys || []);
      archiveLoadedRef.current = true;
    } catch (err) {
      console.error('Failed loading archive list:', err);
    } finally {
      archiveInFlightRef.current = false;
    }
  }

  function fetchGameData(modeOverride) {
    fetchTodayJourney(modeOverride || gameMode);
    fetchSecondaryData();
    if (archiveLoadedRef.current) {
      fetchArchiveList();
    }
  }

  useEffect(() => {
    let authGen = 0;
    let unsubProfile = null;
    let unsubRuns = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      const gen = ++authGen;
      unsubProfile?.();
      unsubRuns?.();
      unsubProfile = null;
      unsubRuns = null;

      setUser(u);
      setAuthReady(true);

      if (u) {
        saveAuthSessionHint(true);
        setTodayRunChecked(false);

        // Automatic Guest -> Google Sync for any journeys completed before sign-in
        const guestMap = loadGuestRuns();
        const guestList = Object.values(guestMap);
        if (guestList.length > 0) {
          apiFetch('/api/sync-guest-runs', {
            method: 'POST',
            body: JSON.stringify({ runs: guestList }),
          })
            .then((res) => {
              if (res?.syncedIds?.length) {
                clearSyncedGuestRuns(res.syncedIds);
                if (res.syncedCount > 0) {
                  setGuestSyncNotice(
                    `Sincronizamos ${res.syncedCount} ${res.syncedCount === 1 ? 'jornada que você jogou' : 'jornadas que você jogou'} como convidado para sua conta Google!`
                  );
                }
                fetchGameData();
              }
            })
            .catch(() => {});
        }

        // Dynamically load firebase/firestore only when a Google user is signed in
        const uid = u.uid;
        loadFirestore()
          .then(({ db, collection, doc, onSnapshot, query, where }) => {
            if (gen !== authGen) return;

            const profileRef = doc(db, 'userProfiles', uid);
            unsubProfile = onSnapshot(
              profileRef,
              (snap) => {
                if (snap.exists()) {
                  setProfile((prev) => ({ ...prev, ...snap.data() }));
                } else {
                  setProfile((prev) => ({
                    ...prev,
                    ownerId: uid,
                    nickname: u.displayName || u.email?.split('@')[0] || 'Viajante',
                  }));
                }
              },
              (err) => handleFirestoreError(err, OperationType.GET, `userProfiles/${uid}`)
            );

            const runsQ = query(collection(db, 'journeyRuns'), where('ownerId', '==', uid));
            unsubRuns = onSnapshot(
              runsQ,
              (snap) => {
                setMyRunsCount(snap.size);
              },
              (err) => handleFirestoreError(err, OperationType.LIST, 'journeyRuns')
            );
          })
          .catch((err) => console.warn('Firestore lazy load failed:', err?.message || err));
      } else {
        saveAuthSessionHint(false);
        clearCachedUserRuns();
        setTodayRunChecked(true);
        setIsAdmin(false);
        setTodayRun((prev) => {
          if (prev?.isGuestLocalRun) return prev;
          return loadLocalCompletedRun(todayJourneyRef.current?.id, { allowUserCache: false });
        });
        setApprovedAppeals([]);
        setMyRunsCount(0);
      }
    });

    return () => {
      authGen += 1;
      unsubAuth();
      unsubProfile?.();
      unsubRuns?.();
    };
  }, []);

  // If HTML bootstrap is absent (e.g., Vite dev server or timeout fallback), fetch today's journey immediately without waiting for authReady
  useEffect(() => {
    if (!pickBootstrappedJourney(bootstrapRef.current, gameMode)) {
      fetchedPublicTodayOnMountRef.current = true;
      fetchTodayJourney(gameMode);
    }
  }, []);

  // Once authReady resolves, hydrate signed-in today state (or missing bootstrap) and fire secondary slices independently in the background
  useEffect(() => {
    if (!authReady) return;
    const hasBootJourney = Boolean(pickBootstrappedJourney(bootstrapRef.current, gameMode));
    if (user || (!hasBootJourney && !fetchedPublicTodayOnMountRef.current)) {
      fetchTodayJourney(gameMode);
    }
    fetchSecondaryData({
      includeConfig: !bootstrapRef.current?.appConfig,
      activeUser: user,
    });
    if (archiveLoadedRef.current) {
      fetchArchiveList();
    }
  }, [authReady, user?.uid]);

  // Lazily fetch /api/journeys only when the user opens Archive or Live tab
  useEffect(() => {
    if ((tab === 'archive' || tab === 'live') && !archiveLoadedRef.current) {
      fetchArchiveList();
    }
  }, [tab]);

  // Silent Push Auto-Heal (dynamically imports reminders.js only when notification permission is already granted)
  useEffect(() => {
    if (!authReady || !appConfig?.fcmVapidKey) return;
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
    let cancelled = false;
    let idleId = null;
    const timerId = setTimeout(() => {
      const run = () => {
        if (cancelled) return;
        import('./utils/reminders.js')
          .then(({ syncExistingPushSubscription }) => {
            if (cancelled) return;
            return syncExistingPushSubscription({
              vapidKey: appConfig.fcmVapidKey,
              userUid: user?.uid || '',
            });
          })
          .catch(() => {});
      };
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(run, { timeout: 4000 });
      } else {
        run();
      }
    }, 2800);
    return () => {
      cancelled = true;
      clearTimeout(timerId);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [authReady, appConfig?.fcmVapidKey, user?.uid]);

  function handleChangeGameMode(nextMode) {
    const clean = nextMode === 'sub15' ? 'sub15' : 'classic';
    setGameMode(clean);
    saveGameMode(clean);
    setActiveArchiveJourney(null);
    setActiveArchiveRun(null);
    const bootJourney = pickBootstrappedJourney(bootstrapRef.current, clean);
    const cachedRun = loadLocalCompletedRun(bootJourney?.id, {
      allowUserCache: Boolean(user || INITIAL_AUTH_HINT),
    });
    if (bootJourney) {
      setTodayJourney(bootJourney);
      setTodayRun(cachedRun);
    } else {
      setTodayRun(null);
    }
    if ((user || (INITIAL_AUTH_HINT && !authReady)) && !cachedRun) {
      setTodayRunChecked(false);
    }
    fetchTodayJourney(clean);
  }

  async function handleSignOut() {
    clearCachedUserRuns();
    saveAuthSessionHint(false);
    setTodayRun(null);
    await signOutUser();
  }

  async function handleSignIn() {
    setAuthPopupError('');
    try {
      const u = await signInWithGoogle();
      return u;
    } catch (err) {
      const code = err?.code || '';
      if (
        isEmbeddedPreview() ||
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setAuthPopupError(
          'Entrar com o Google requer uma janela de navegador dedicada (não bloqueada por pop-ups).'
        );
      } else {
        setAuthPopupError(err?.message || 'Não foi possível entrar.');
      }
      return null;
    }
  }

  async function handleSaveSettings(partial) {
    const next = { ...profile, ...partial };
    setProfile(next);

    if (user) {
      try {
        const { db, doc, setDoc } = await loadFirestore();
        const profileRef = doc(db, 'userProfiles', user.uid);
        await setDoc(
          profileRef,
          {
            ownerId: user.uid,
            nickname: next.nickname || user.displayName || 'Viajante',
            district: next.district || '',
            textSize: next.textSize || 'standard',
            timerEnabled: next.timerEnabled ?? true,
            soundEnabled: next.soundEnabled ?? true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `userProfiles/${user.uid}`);
      }
    }
  }

  async function handleOpenArchivePlay(journeyId) {
    try {
      const data = await apiFetch(`/api/journeys/${journeyId}/play`);
      setActiveArchiveJourney(data.journey);
      setActiveArchiveRun(data.existingRun || null);
      navigateTab('today');
    } catch (err) {
      alert(err.message);
    }
  }

  async function dismissApprovedAppeals() {
    const ids = approvedAppeals.map((a) => a.id);
    setApprovedAppeals([]);
    if (ids.length > 0 && user) {
      await apiFetch('/api/appeals/ack', {
        method: 'POST',
        body: JSON.stringify({ ids }),
      }).catch(() => {});
    }
  }

  async function dismissNudges() {
    setNudges([]);
    await apiFetch('/api/nudges/seen', {
      method: 'POST',
      body: JSON.stringify({
        guestId: user ? undefined : getPersistentGuestId(),
      }),
    }).catch(() => {});
  }

  const showingArchiveGame = tab === 'today' && Boolean(activeArchiveJourney);
  const isSoundOn = (profile?.soundEnabled ?? true) && !soundMutedLocal;
  const isTimerOn = profile?.timerEnabled ?? true;

  function openArchiveWithFilter(filter = 'all') {
    setArchiveFilterReq((prev) => ({ filter, seq: prev.seq + 1 }));
    setMenuOpen(false);
    navigateTab('archive');
  }

  function openMoreSection(section = 'guide') {
    setMoreSectionReq((prev) => ({ section, seq: prev.seq + 1 }));
    setMenuOpen(false);
    navigateTab('more');
  }

  function toggleMenuSound() {
    const nextSound = !isSoundOn;
    setSoundMutedLocal(!nextSound);
    try {
      localStorage.setItem('voltinha_sound_muted_v1', nextSound ? '0' : '1');
    } catch {}
    handleSaveSettings({ soundEnabled: nextSound });
  }

  function toggleMenuTimer() {
    handleSaveSettings({ timerEnabled: !isTimerOn });
  }

  return (
    <div>
      <NewYearFireworksSalute theme={visualTheme} />
      <div className="azulejo-strip" />

      <header className="topbar">
        <div className="topbar-inner">
          <button
            className="brand"
            onClick={() => {
              setActiveArchiveJourney(null);
              navigateTab('today');
            }}
          >
            <VoltinhaLogoMark size={44} />
            <span>
              <span className="brand-title">Voltinha</span>
            </span>
          </button>

          <nav className="nav-tabs" aria-label="Navegação principal">
            {(() => {
              const inact = visualTheme === 'dark' ? 'inactive_dark' : 'inactive_light';
              const navSrc = (key, active) =>
                `/images/sprites/nav_${key}_${active ? 'active' : inact}.png?v=4`;
              return (
                <>
                  <button
                    className={`nav-btn ${tab === 'today' ? 'active' : ''}`}
                    onClick={() => {
                      setActiveArchiveJourney(null);
                      navigateTab('today');
                    }}
                  >
                    <img
                      src={navSrc('hoje', tab === 'today')}
                      alt=""
                      width={22}
                      height={22}
                      className="pt-pixel-sprite nav-desktop-sprite"
                      aria-hidden="true"
                    />
                    Hoje
                  </button>
                  <button
                    className={`nav-btn nav-btn-bomba ${tab === 'family' ? 'active' : ''}`}
                    onClick={() => navigateTab('family')}
                  >
                    <img
                      src={navSrc('bomba', tab === 'family')}
                      alt=""
                      width={22}
                      height={22}
                      className="pt-pixel-sprite nav-desktop-sprite"
                      aria-hidden="true"
                    />
                    Bomba
                  </button>
                  <button
                    className={`nav-btn ${tab === 'leagues' ? 'active' : ''}`}
                    onClick={() => navigateTab('leagues')}
                  >
                    <img
                      src={navSrc('ranking', tab === 'leagues')}
                      alt=""
                      width={22}
                      height={22}
                      className="pt-pixel-sprite nav-desktop-sprite"
                      aria-hidden="true"
                    />
                    Ranking
                  </button>
                  <button
                    className={`nav-btn ${tab === 'my_leagues' ? 'active' : ''}`}
                    onClick={() => navigateTab('my_leagues')}
                  >
                    <img
                      src={navSrc('amigos', tab === 'my_leagues')}
                      alt=""
                      width={22}
                      height={22}
                      className="pt-pixel-sprite nav-desktop-sprite"
                      aria-hidden="true"
                    />
                    Ligas
                  </button>
                  <button
                    className={`nav-btn ${tab === 'more' || tab === 'archive' || menuOpen ? 'active' : ''}`}
                    onClick={() => setMenuOpen(true)}
                  >
                    <img
                      src={navSrc('menu', tab === 'more' || tab === 'archive' || menuOpen)}
                      alt=""
                      width={22}
                      height={22}
                      className="pt-pixel-sprite nav-desktop-sprite"
                      aria-hidden="true"
                    />
                    Menu
                  </button>
                </>
              );
            })()}
          </nav>

          <div className="nav-actions">
            {user && (profile?.streak || 0) > 0 && (
              <span
                className="streak-chip streak-chip-discrete"
                title={`Melhor sequência: ${profile?.bestStreak || profile.streak} dias · Folgas salvas: ${profile?.restDaysBanked || 0}/2`}
              >
                <img
                  src="/images/sprites/ico_streak.png"
                  alt=""
                  width={20}
                  height={20}
                  className="pt-pixel-sprite header-micro-sprite"
                  aria-hidden="true"
                />
                <span>{profile.streak}</span>
              </span>
            )}
            {user ? (
              <button
                className="header-user-btn header-user-discrete"
                onClick={() => navigateTab('more')}
                title={`Sua conta · ${user.email || ''}`}
              >
                <span className="header-user-avatar-chip" aria-hidden="true">
                  <GarageVehicleSvg
                    id={garage.avatarId}
                    width={26}
                    height={26}
                    className="header-user-vehicle-img"
                  />
                </span>
                <span className="header-user-name">
                  {(profile?.nickname || user.displayName || 'Conta').split(' ')[0]}
                </span>
              </button>
            ) : (
              <button id="header-signin-btn" className="btn btn-primary btn-sm" onClick={handleSignIn}>
                <span className="signin-desktop-label">Entrar com Google</span>
                <span className="signin-mobile-label">Entrar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className={`container ${tab === 'leagues' || tab === 'my_leagues' || tab === 'live' ? 'container-wide' : ''}`}>
        {authPopupError && (
          <div className="banner banner-gold" style={{ marginBottom: '1rem' }} role="alert">
            <span>{authPopupError}</span>
            <a
              className="btn btn-primary btn-sm"
              href={getStandaloneBrowserUrl()}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} />
              Abrir no navegador para entrar
            </a>
          </div>
        )}

        {approvedAppeals.length > 0 && (
          <div className="banner banner-gold" style={{ marginBottom: '1rem' }}>
            <div>
              <strong>Boas notícias!</strong> Sua resposta{' '}
              {approvedAppeals.map((a) => `"${a.submittedText}" (+${a.awardedKm} km)`).join(', ')} foi
              adicionada à lista e seus quilômetros foram atualizados!
            </div>
            <button className="btn btn-secondary btn-sm" onClick={dismissApprovedAppeals}>
              Fantástico!
            </button>
          </div>
        )}

        {nudges.length > 0 && (
          <div className="banner banner-gold nudge-inbox-banner" style={{ marginBottom: '1rem' }} role="status">
            <div className="nudge-inbox-content">
              <strong>
                {nudges.length === 1 ? 'Você recebeu uma reação no ranking!' : `Você recebeu ${nudges.length} reações no ranking!`}
              </strong>
              <div className="nudge-inbox-list">
                {nudges.slice(0, 5).map((n) => (
                  <span key={n.id} className="nudge-inbox-chip">
                    {n.emoji} <strong>{n.fromName}</strong>: “{n.label}”
                  </span>
                ))}
                {nudges.length > 5 && (
                  <span className="nudge-inbox-chip">+{nudges.length - 5} mais</span>
                )}
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={dismissNudges}>
              OK
            </button>
          </div>
        )}

        {guestSyncNotice && (
          <div className="banner banner-gold" style={{ marginBottom: '1rem' }}>
            <span>🎉 {guestSyncNotice}</span>
            <button className="btn btn-secondary btn-sm" onClick={() => setGuestSyncNotice('')}>
              Ótimo!
            </button>
          </div>
        )}

        {challengeNotice && (
          <div className="banner banner-blue" style={{ marginBottom: '1rem' }}>
            <span>{challengeNotice}</span>
            <button className="btn btn-secondary btn-sm" onClick={dismissChallenge}>
              Fechar
            </button>
          </div>
        )}

        {tab === 'today' && (
          <PlayView
            journey={showingArchiveGame ? activeArchiveJourney : todayJourney}
            existingRun={showingArchiveGame ? activeArchiveRun : todayRun}
            checkingExistingRun={
              !showingArchiveGame &&
              !todayRun &&
              ((INITIAL_AUTH_HINT && !authReady) || (Boolean(user) && !todayRunChecked))
            }
            isArchivePlay={showingArchiveGame}
            msUntilMidnight={showingArchiveGame ? null : msUntilMidnight}
            user={user}
            profile={profile}
            appConfig={appConfig}
            visualTheme={visualTheme}
            avatarId={garage.avatarId}
            gameMode={gameMode}
            onChangeGameMode={handleChangeGameMode}
            activeChallenge={activeChallenge}
            onDismissChallenge={dismissChallenge}
            banterChallenge={banterChallenge}
            onDismissBanter={() => setBanterChallenge(null)}
            onPlayPraias={() => handleOpenArchivePlay('praias-01')}
            onPlayNatal={() => handleOpenArchivePlay('natal-01')}
            onOpenBomb={() => navigateTab('family')}
            onOpenRanking={() => navigateTab('leagues')}
            onOpenArchive={() => navigateTab('archive')}
            onOpenGarage={() => setGarageModalOpen(true)}
            onOpenMenu={() => setMenuOpen(true)}
            onRequireSignIn={handleSignIn}
            onGameplayActiveChange={setIsPlayingDaily}
            onRunSaved={(run, updatedProfile, wasArchive) => {
              if (updatedProfile) setProfile((p) => ({ ...p, ...updatedProfile }));
              if (wasArchive) {
                setActiveArchiveRun(run);
              } else {
                if (todayJourney?.id && !run?.isGuestLocalRun) {
                  saveCachedUserRun(todayJourney.id, run, user?.uid || '');
                }
                setTodayRun(run);
              }
              if (!run?.isGuestLocalRun) {
                fetchGameData();
              }
            }}
            onBackToToday={() => setActiveArchiveJourney(null)}
          />
        )}

        <Suspense
          fallback={
            <div className="card" style={{ padding: '1.25rem', color: 'var(--ink-muted)' }}>
              Carregando…
            </div>
          }
        >
          {tab === 'family' && (
            <BombPartyView initialCode={initialBombCode} profile={profile} />
          )}

          {tab === 'archive' && (
            <ArchiveView
              journeys={archiveList}
              user={user}
              appConfig={appConfig}
              initialFilter={archiveFilterReq.filter}
              filterSeq={archiveFilterReq.seq}
              onRequireSignIn={handleSignIn}
              onPlayArchive={handleOpenArchivePlay}
            />
          )}

          {(tab === 'leagues' || tab === 'my_leagues') && (
            <LeaguesView
              user={user}
              profile={profile}
              garage={garage}
              onGarageUpdate={setGarage}
              gameMode={gameMode}
              initialInviteCode={initialLeagueCode}
              forcedSubtab={tab === 'my_leagues' ? 'mine' : 'players'}
              onRequireSignIn={handleSignIn}
              onProfileRefresh={fetchGameData}
              onPlaySpecialJourney={handleOpenArchivePlay}
            />
          )}

          {tab === 'live' && (
            <LiveRoomView
              user={user}
              journeys={archiveList}
              onRequireSignIn={handleSignIn}
            />
          )}

          {tab === 'more' && (
            <MoreView
              user={user}
              profile={{ ...profile, journeysCompleted: profile?.journeysCompleted || myRunsCount }}
              isAdmin={isAdmin}
              appConfig={appConfig}
              visualTheme={visualTheme}
              initialSection={moreSectionReq.section}
              sectionSeq={moreSectionReq.seq}
              onChangeVisualTheme={setVisualTheme}
              onConfigSaved={(nextCfg) => setAppConfig((prev) => ({ ...prev, ...nextCfg }))}
              onJourneyScheduled={fetchGameData}
              onRequireSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSaveSettings={handleSaveSettings}
            />
          )}
          {(tab === 'privacy' || tab === 'terms' || tab === 'contact') && (
            <LegalPages
              page={tab}
              onBack={() => navigateTab('today')}
              onOpenSuggest={() => openMoreSection('suggest')}
            />
          )}
        </Suspense>

        {tab !== 'family' && (
        <footer className="site-footer" aria-label="Informações legais">
          <div className="site-footer-links">
            <a
              href="/privacidade"
              onClick={(e) => {
                e.preventDefault();
                navigateTab('privacy');
              }}
            >
              Privacidade & Cookies
            </a>
            <span>·</span>
            <a
              href="/termos"
              onClick={(e) => {
                e.preventDefault();
                navigateTab('terms');
              }}
            >
              Termos de Uso
            </a>
            <span>·</span>
            <a
              href="/contato"
              onClick={(e) => {
                e.preventDefault();
                navigateTab('contact');
              }}
            >
              Contato
            </a>
            <span>·</span>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTab('more');
              }}
            >
              Como jogar
            </a>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
            © {new Date().getFullYear()} Voltinha Brasil · {getDisplayDomain()} · Feito para o Brasil
          </div>
        </footer>
        )}
        {tab !== 'family' && !(tab === 'today' && isPlayingDaily) && (
          <BombFabOverlay
            onLaunch={() => navigateTab('family')}
            soundEnabled={profile?.soundEnabled !== false}
          />
        )}
      </main>

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {(() => {
          const inact = visualTheme === 'dark' ? 'inactive_dark' : 'inactive_light';
          const navSrc = (key, active) =>
            `/images/sprites/nav_${key}_${active ? 'active' : inact}.png?v=4`;
          return (
            <>
              <button
                className={`mobile-nav-btn ${tab === 'today' ? 'active' : ''}`}
                onClick={() => {
                  setActiveArchiveJourney(null);
                  navigateTab('today');
                }}
              >
                <img
                  src={navSrc('hoje', tab === 'today')}
                  alt=""
                  width={32}
                  height={32}
                  className="pt-pixel-sprite pt-nav-sprite"
                  aria-hidden="true"
                />
                Hoje
              </button>
              <button
                className={`mobile-nav-btn mobile-nav-bomb ${tab === 'family' ? 'active' : ''}`}
                onClick={() => navigateTab('family')}
              >
                <span className="mobile-nav-icon-wrap">
                  <img
                    src={navSrc('bomba', tab === 'family')}
                    alt=""
                    width={32}
                    height={32}
                    className="pt-pixel-sprite pt-nav-sprite"
                    aria-hidden="true"
                  />
                  <span className="mobile-nav-novo">Novo</span>
                </span>
                Bomba
              </button>
              <button
                className={`mobile-nav-btn ${tab === 'leagues' ? 'active' : ''}`}
                onClick={() => navigateTab('leagues')}
              >
                <img
                  src={navSrc('ranking', tab === 'leagues')}
                  alt=""
                  width={32}
                  height={32}
                  className="pt-pixel-sprite pt-nav-sprite"
                  aria-hidden="true"
                />
                Ranking
              </button>
              <button
                className={`mobile-nav-btn ${tab === 'my_leagues' ? 'active' : ''}`}
                onClick={() => navigateTab('my_leagues')}
              >
                <img
                  src={navSrc('amigos', tab === 'my_leagues')}
                  alt=""
                  width={32}
                  height={32}
                  className="pt-pixel-sprite pt-nav-sprite"
                  aria-hidden="true"
                />
                Ligas
              </button>
              <button
                className={`mobile-nav-btn ${tab === 'more' || tab === 'archive' || menuOpen ? 'active' : ''}`}
                onClick={() => setMenuOpen(true)}
              >
                <img
                  src={navSrc('menu', tab === 'more' || tab === 'archive' || menuOpen)}
                  alt=""
                  width={32}
                  height={32}
                  className="pt-pixel-sprite pt-nav-sprite"
                  aria-hidden="true"
                />
                Menu
              </button>
            </>
          );
        })()}
      </nav>

      {/* Voltinha Brasil Slide-Over Menu Drawer */}
      {menuOpen && (() => {
        const currentVehicle = getAvatarById(garage.avatarId);
        const unlockedCount =
          Array.isArray(garage?.unlockedAvatars) && garage.unlockedAvatars.length > 0
            ? garage.unlockedAvatars.length
            : 1;
        const travelerName = profile?.nickname || user?.displayName || 'Viajante';
        const isSpecialActive =
          (tab === 'archive' && archiveFilterReq.filter === 'special') ||
          (tab === 'today' && Boolean(activeArchiveJourney?.isSpecial));

        const navTiles = [
          {
            key: 'hoje',
            label: 'Hoje',
            src: '/images/sprites/nav_hoje_active.png?v=4',
            isNavSprite: true,
            active: tab === 'today' && !activeArchiveJourney,
            onClick: () => {
              setActiveArchiveJourney(null);
              setMenuOpen(false);
              navigateTab('today');
            },
          },
          {
            key: 'arquivo',
            label: 'Arquivo',
            src: '/images/sprites/nav_arquivo_active.png?v=4',
            isNavSprite: true,
            active: tab === 'archive' && archiveFilterReq.filter !== 'special',
            onClick: () => openArchiveWithFilter('all'),
          },
          {
            key: 'bomba',
            label: 'Bomba',
            src: '/images/sprites/nav_bomba_active.png?v=4',
            isNavSprite: true,
            active: tab === 'family',
            onClick: () => {
              setMenuOpen(false);
              navigateTab('family');
            },
          },
          {
            key: 'ligas',
            label: 'Ligas',
            src: '/images/sprites/nav_amigos_active.png?v=4',
            isNavSprite: true,
            active: tab === 'my_leagues',
            onClick: () => {
              setMenuOpen(false);
              navigateTab('my_leagues');
            },
          },
          {
            key: 'ranking',
            label: 'Ranking',
            src: '/images/sprites/nav_ranking_active.png?v=4',
            isNavSprite: true,
            active: tab === 'leagues',
            onClick: () => {
              setMenuOpen(false);
              navigateTab('leagues');
            },
          },
          {
            key: 'especiais',
            label: 'Especiais',
            src: '/images/sprites/trp_adamastor.png?v=4',
            isNavSprite: false,
            active: isSpecialActive,
            onClick: () => openArchiveWithFilter('special'),
          },
        ];

        return (
          <div
            className="voltinha-menu-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            onClick={() => setMenuOpen(false)}
          >
            <div className="voltinha-menu-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="menu-drawer-head">
                <h2 className="menu-drawer-title">Menu</h2>
                <button
                  type="button"
                  className="menu-close-btn"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Fechar menu"
                >
                  <X size={18} />
                </button>
              </div>

              <section className="menu-traveler-card" aria-label="Viajante e Garagem">
                <div className="menu-traveler-top">
                  <span className="menu-traveler-badge" aria-hidden="true">
                    <GarageVehicleSvg
                      id={garage.avatarId}
                      width={38}
                      height={38}
                      className="menu-traveler-vehicle"
                    />
                  </span>
                  <div className="menu-traveler-meta">
                    <div className="menu-traveler-name">{travelerName}</div>
                    <div className="menu-traveler-sub">
                      {currentVehicle.name} · {unlockedCount}/{GARAGE_AVATARS.length} na Garagem
                    </div>
                  </div>
                </div>
                <div className="menu-traveler-actions">
                  <button
                    type="button"
                    className="menu-traveler-btn menu-traveler-btn-secondary"
                    onClick={() => {
                      setMenuOpen(false);
                      setGarageModalOpen(true);
                    }}
                  >
                    Abrir Garagem
                  </button>
                  {user ? (
                    <button
                      type="button"
                      className="menu-traveler-btn menu-traveler-btn-secondary"
                      onClick={() => openMoreSection('settings')}
                    >
                      Meu Perfil
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="menu-traveler-btn menu-traveler-btn-primary"
                      onClick={() => {
                        setMenuOpen(false);
                        handleSignIn();
                      }}
                    >
                      Entrar
                    </button>
                  )}
                </div>
              </section>

              <section className="menu-section" aria-label="Para onde vamos?">
                <div className="menu-section-label">Para onde vamos?</div>
                <div className="menu-nav-grid">
                  {navTiles.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`menu-grid-tile ${item.active ? 'is-active' : ''}`}
                      aria-current={item.active ? 'page' : undefined}
                      onClick={item.onClick}
                    >
                      <img
                        src={item.src}
                        alt=""
                        width={26}
                        height={26}
                        className={`pt-pixel-sprite ${item.isNavSprite ? 'menu-grid-nav-sprite' : 'menu-grid-trophy-sprite'}`}
                        aria-hidden="true"
                      />
                      <span className="menu-grid-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="menu-section" aria-label="Preferências de Viagem">
                <div className="menu-section-label">Preferências de Viagem</div>
                <div className="menu-prefs-box">
                  <button
                    type="button"
                    className="menu-pref-row"
                    onClick={toggleMenuSound}
                    aria-pressed={isSoundOn}
                  >
                    <span className="menu-pref-left">
                      {isSoundOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                      <span>Efeitos sonoros</span>
                    </span>
                    <span className={`menu-pref-state ${isSoundOn ? 'is-on' : ''}`}>
                      {isSoundOn ? 'Ligado' : 'Mudo'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="menu-pref-row"
                    onClick={() => setVisualTheme(visualTheme === 'dark' ? 'board' : 'dark')}
                    aria-pressed={visualTheme === 'dark'}
                  >
                    <span className="menu-pref-left">
                      {visualTheme === 'dark' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
                      <span>Aparência</span>
                    </span>
                    <span className="menu-pref-state is-on">
                      {visualTheme === 'dark' ? 'Escuro' : 'Claro'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="menu-pref-row"
                    onClick={toggleMenuTimer}
                    aria-pressed={isTimerOn}
                  >
                    <span className="menu-pref-left">
                      <Clock size={16} aria-hidden="true" />
                      <span>Cronômetro</span>
                    </span>
                    <span className={`menu-pref-state ${isTimerOn ? 'is-on' : ''}`}>
                      {isTimerOn ? (gameMode === 'sub15' ? '45s' : '30s') : 'Desligado'}
                    </span>
                  </button>
                </div>
              </section>

              <footer className="menu-drawer-footer">
                <div className="menu-footer-pills">
                  <button
                    type="button"
                    className="menu-footer-pill"
                    onClick={() => openMoreSection('guide')}
                  >
                    Como jogar
                  </button>
                  <button
                    type="button"
                    className="menu-footer-pill"
                    onClick={() => openMoreSection('suggest')}
                  >
                    Sugerir pergunta
                  </button>
                  <button
                    type="button"
                    className="menu-footer-pill"
                    onClick={() => openMoreSection(isAdmin ? 'curator' : 'settings')}
                  >
                    {isAdmin ? 'Curadoria' : 'Configurações'}
                  </button>
                </div>
                <div className="menu-legal-row">
                  <button
                    type="button"
                    className="menu-legal-link"
                    onClick={() => {
                      setMenuOpen(false);
                      navigateTab('privacy');
                    }}
                  >
                    Privacidade
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    className="menu-legal-link"
                    onClick={() => {
                      setMenuOpen(false);
                      navigateTab('terms');
                    }}
                  >
                    Termos
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    className="menu-legal-link"
                    onClick={() => {
                      setMenuOpen(false);
                      navigateTab('contact');
                    }}
                  >
                    Contato
                  </button>
                </div>
              </footer>
            </div>
          </div>
        );
      })()}

      {garageModalOpen && (
        <Suspense fallback={null}>
          <GarageModal
            open
            user={user}
            garage={garage}
            onGarageUpdate={setGarage}
            onClose={() => setGarageModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

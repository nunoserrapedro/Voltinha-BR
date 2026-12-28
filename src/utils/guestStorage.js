const GUEST_RUNS_KEY = 'voltinha_guest_runs_v1';
const THEME_KEY = 'voltinha_game_skin_v5';

export const VISUAL_THEMES = [
  {
    id: 'board',
    name: 'Claro',
    desc: 'Branco quente minimalista brasileiro',
    swatches: ['#FFFBF4', '#16161D', '#E8502B'],
  },
  {
    id: 'dark',
    name: 'Entardecer',
    desc: 'Modo escuro cor de pôr do sol tropical',
    swatches: ['#161626', '#F8F4EC', '#F0643C'],
  },
];

export function loadVisualTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'board') return saved;
  } catch {
    // ignore storage errors
  }
  return 'board';
}

export function saveVisualTheme(themeId) {
  try {
    localStorage.setItem(THEME_KEY, themeId === 'dark' ? 'dark' : 'board');
  } catch {
    // ignore storage errors
  }
}

export function loadGuestRuns() {
  try {
    const raw = localStorage.getItem(GUEST_RUNS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveGuestRun(journey, answers, timerOff = false) {
  if (!journey?.id || !Array.isArray(answers) || answers.length !== 7) return;
  try {
    const current = loadGuestRuns();
    const todaySaoPaulo = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    current[journey.id] = {
      journeyId: journey.id,
      dateStr: journey.dateStr,
      playedDateStr: todaySaoPaulo,
      answers,
      timerOff: Boolean(timerOff),
      totalKm: answers.reduce((sum, a) => sum + (a?.km || 0), 0),
      completedAt: new Date().toISOString(),
    };
    localStorage.setItem(GUEST_RUNS_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

export function clearSyncedGuestRuns(syncedIds = []) {
  try {
    const current = loadGuestRuns();
    for (const id of syncedIds) {
      delete current[id];
    }
    if (Object.keys(current).length === 0) {
      localStorage.removeItem(GUEST_RUNS_KEY);
    } else {
      localStorage.setItem(GUEST_RUNS_KEY, JSON.stringify(current));
    }
  } catch {
    // ignore storage errors
  }
}

const GUEST_ID_KEY = 'voltinha_guest_id_v1';
const GUEST_NICK_KEY = 'voltinha_guest_nick_v1';

export function getPersistentGuestId() {
  if (typeof window === 'undefined') return 'vg_ssr_guest_01';
  try {
    let gid = localStorage.getItem(GUEST_ID_KEY);
    if (!gid || !/^vg_[a-zA-Z0-9_-]{8,48}$/.test(gid)) {
      gid = `vg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(GUEST_ID_KEY, gid);
    }
    return gid;
  } catch {
    return `vg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function loadGuestNickname() {
  try {
    return localStorage.getItem(GUEST_NICK_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGuestNickname(nick) {
  try {
    const clean = String(nick || '').trim().slice(0, 24);
    if (clean) localStorage.setItem(GUEST_NICK_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

const DISTRICT_KEY = 'voltinha_district_v1';

export function loadSavedDistrict() {
  try {
    return localStorage.getItem(DISTRICT_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSavedDistrict(districtId) {
  try {
    const clean = String(districtId || '').trim();
    if (clean) localStorage.setItem(DISTRICT_KEY, clean);
  } catch {
    // ignore storage errors
  }
}

const GAME_MODE_KEY = 'voltinha_game_mode_v1';

export function loadGameMode() {
  try {
    const v = localStorage.getItem(GAME_MODE_KEY);
    return v === 'sub15' ? 'sub15' : 'classic';
  } catch {
    return 'classic';
  }
}

export function saveGameMode(mode) {
  try {
    localStorage.setItem(GAME_MODE_KEY, mode === 'sub15' ? 'sub15' : 'classic');
  } catch {
    // ignore storage errors
  }
}

const AUTH_HINT_KEY = 'voltinha_auth_hint_v1';
const USER_COMPLETED_RUNS_KEY = 'voltinha_completed_runs_v1';
const MAX_CACHED_USER_RUNS = 6;

export function loadAuthSessionHint() {
  try {
    return localStorage.getItem(AUTH_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveAuthSessionHint(isSignedIn) {
  try {
    if (isSignedIn) {
      localStorage.setItem(AUTH_HINT_KEY, '1');
    } else {
      localStorage.removeItem(AUTH_HINT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function loadCachedUserRuns() {
  try {
    const raw = localStorage.getItem(USER_COMPLETED_RUNS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCachedUserRun(journeyId, run, uid = '') {
  if (!journeyId || !run || !Array.isArray(run.answers) || run.answers.length === 0) return;
  try {
    const current = loadCachedUserRuns();
    current[journeyId] = {
      ...run,
      journeyId,
      ownerId: uid || run.ownerId || '',
      isGuestLocalRun: false,
      cachedAt: Date.now(),
    };

    const entries = Object.entries(current).sort(
      (a, b) => Number(b[1]?.cachedAt || 0) - Number(a[1]?.cachedAt || 0)
    );
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHED_USER_RUNS));
    localStorage.setItem(USER_COMPLETED_RUNS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function clearCachedUserRuns() {
  try {
    localStorage.removeItem(USER_COMPLETED_RUNS_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadLocalCompletedRun(journeyId, { allowUserCache = true } = {}) {
  if (!journeyId) return null;
  if (allowUserCache) {
    const userRuns = loadCachedUserRuns();
    const uRun = userRuns[journeyId];
    if (uRun && Array.isArray(uRun.answers) && uRun.answers.length > 0) {
      return { ...uRun, isGuestLocalRun: false };
    }
  }
  const guestRuns = loadGuestRuns();
  const gRun = guestRuns[journeyId];
  if (gRun && Array.isArray(gRun.answers) && gRun.answers.length > 0) {
    return { ...gRun, isGuestLocalRun: true };
  }
  return null;
}

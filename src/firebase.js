import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

// Add the BR production domain here ONLY after adding https://<br-domain>/__/auth/handler
// to the OAuth 2.0 Web Client's Authorized redirect URIs in Google Cloud Console.
const BRANDED_AUTH_DOMAINS = new Set([]);
const resolvedFirebaseConfig =
  typeof window !== 'undefined' && BRANDED_AUTH_DOMAINS.has(window.location.hostname)
    ? { ...firebaseConfig, authDomain: window.location.hostname }
    : firebaseConfig;

export const app = initializeApp(resolvedFirebaseConfig);
export const auth = getAuth(app);

let firestoreClientPromise = null;
export function loadFirestore() {
  if (!firestoreClientPromise) {
    firestoreClientPromise = import('firebase/firestore').then((mod) => ({
      ...mod,
      db: mod.getFirestore(app, firebaseConfig.firestoreDatabaseId),
    }));
  }
  return firestoreClientPromise;
}

const APP_CHECK_SITE_KEY = '6LfXF1IuAAAAAPFOLfuP3KsjnC7r1BPh_JUXvZtQ';
let appCheckInitPromise = null;

function ensureAppCheck() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!appCheckInitPromise) {
    appCheckInitPromise = import('firebase/app-check')
      .then(({ initializeAppCheck, ReCaptchaEnterpriseProvider, getToken }) => {
        const instance = initializeAppCheck(app, {
          provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),
          isTokenAutoRefreshEnabled: true,
        });
        return { instance, getToken };
      })
      .catch((err) => {
        console.warn('[AppCheck] init skipped:', err?.message || err);
        return null;
      });
  }
  return appCheckInitPromise;
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(
        () => {
          ensureAppCheck().catch(() => {});
        },
        { timeout: 3000 }
      );
    } else {
      ensureAppCheck().catch(() => {});
    }
  }, 2200);
}

async function getSafeAppCheckToken() {
  try {
    const ac = await Promise.race([
      ensureAppCheck(),
      new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
    ]);
    if (!ac?.instance || !ac?.getToken) return '';
    const res = await Promise.race([
      ac.getToken(ac.instance, false),
      new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
    ]);
    return res?.token || '';
  } catch {
    return '';
  }
}

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneBrowserUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedPreview() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle() {
  // Normalize 127.0.0.1 to localhost before popup auth
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser() {
  await signOut(auth);
}

export async function apiFetch(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  // Silently attach Firebase App Check token on AI-backed endpoints (lazy-loaded on demand)
  if (
    typeof url === 'string' &&
    (url.includes('/api/lynx-avatar') ||
      url.includes('/check') ||
      url.includes('/api/appeals') ||
      url.includes('/api/bomb/'))
  ) {
    const acToken = await getSafeAppCheckToken();
    if (acToken) {
      headers['X-Firebase-AppCheck'] = acToken;
    }
  }

  const controller = new AbortController();
  const timeoutMs = Number(options.timeoutMs) || 12000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, { ...options, headers, signal: options.signal || controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error('Conexão lenta ou interrompida — tente novamente!');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

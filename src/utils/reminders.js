import { app, apiFetch, auth } from '../firebase.js';
import { getDisplayDomain, getPublicOrigin } from '../config/brand.js';
import { getPersistentGuestId } from './guestStorage.js';

const PUSH_SUB_KEY = 'voltinha_push_subscribed_v1';
const PUSH_SYNC_META_KEY = 'voltinha_push_sync_meta_v1';
const PUSH_SYNC_TTL_MS = 24 * 60 * 60 * 1000;

function readPushSyncMeta() {
  try {
    const raw = window.localStorage.getItem(PUSH_SYNC_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writePushSyncMeta(userUid = '') {
  try {
    window.localStorage.setItem(PUSH_SUB_KEY, '1');
    window.localStorage.setItem(
      PUSH_SYNC_META_KEY,
      JSON.stringify({ syncedAt: Date.now(), userUid: userUid || '' })
    );
  } catch {
    // ignore storage errors
  }
}

export function isPushSubscribedLocally() {
  try {
    return window.localStorage.getItem(PUSH_SUB_KEY) === '1';
  } catch {
    return false;
  }
}

export function isIosNonStandalone() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || navigator.standalone === true;
  return isIos && !isStandalone;
}

/**
 * Generates and downloads a recurring daily RFC-5545 .ics calendar reminder
 * that works natively on iPhone (Apple Calendar), Android (Google Calendar), and Desktop.
 */
export function downloadDailyCalendarReminder({ hour = 20, minute = 0 } = {}) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hour, minute, 0);
  const end = new Date(start.getTime() + 10 * 60 * 1000);

  const pad = (n) => String(n).padStart(2, '0');
  const fmtLocal = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const fmtUtc = (d) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

  const siteOrigin = getPublicOrigin();
  const siteDomain = getDisplayDomain();
  const uid = `voltinha-daily-${hour}${pad(minute)}@${siteDomain}`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Voltinha Brasil//Lembrete Diario//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${fmtUtc(now)}`,
    `DTSTART;TZID=America/Sao_Paulo:${fmtLocal(start)}`,
    `DTEND;TZID=America/Sao_Paulo:${fmtLocal(end)}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:🧭 Voltinha Brasil de Hoje — Trivia pelo Brasil',
    `DESCRIPTION:7 perguntas sobre o Brasil\\, 30 segundos cada! Jogue agora e mantenha sua sequência: ${siteOrigin}`,
    `URL:${siteOrigin}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Hora da sua Voltinha diária pelo Brasil! 🇧🇷',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `voltinha-br-lembrete-${pad(hour)}h${pad(minute)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Subscribes the user's browser/PWA to Firebase Cloud Messaging (FCM) daily reminders.
 */
export async function subscribeToDailyPush({ vapidKey = '', preferredHour = 20 } = {}) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    throw new Error('Este navegador não suporta notificações push. Use o Lembrete no Calendário!');
  }

  if (isIosNonStandalone()) {
    throw new Error(
      'No iPhone, toque em Compartilhar → "Adicionar à Tela de Início" e abra a Voltinha Brasil pelo ícone para ativar notificações push (ou use o Calendário em 1 toque!).'
    );
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Permissão de notificações recusada. Você pode ativar nas configurações do navegador ou usar o Calendário.');
  }

  const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
  const supported = await isSupported().catch(() => false);
  if (!supported || !('serviceWorker' in navigator)) {
    throw new Error('Notificações em segundo plano não são suportadas neste dispositivo. Use o Lembrete no Calendário!');
  }

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  await navigator.serviceWorker.ready;

  const cleanVapid = String(vapidKey || '').trim();
  if (!cleanVapid) {
    // Still show a friendly confirmation notification locally and inform admin to paste VAPID key if needed
    registration.showNotification('🧭 Voltinha Brasil · Notificações permitidas!', {
      body: 'Assim que o canal push estiver ligado na Curadoria, você vai receber o lembrete diário.',
      icon: '/icon-192.png',
    });
    throw new Error(
      'Permissão concedida! Nota para admin: cole a Web Push VAPID key do Firebase em Menu → Curadoria → Lembretes para ativar o envio automático.'
    );
  }

  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: cleanVapid,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error('Não foi possível obter o token de notificação. Tente novamente.');
  }

  await apiFetch('/api/reminders/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      token,
      preferredHour,
      guestId: getPersistentGuestId(),
    }),
  });

  writePushSyncMeta(auth.currentUser?.uid || '');

  return { ok: true, token };
}

/**
 * Silently refreshes an already-granted FCM push subscription (never prompts),
 * throttled to once per 24h or immediately when the signed-in userUid changes.
 */
export async function syncExistingPushSubscription({ vapidKey = '', userUid = '' } = {}) {
  try {
    const cleanVapid = String(vapidKey || '').trim();
    if (
      typeof window === 'undefined' ||
      !cleanVapid ||
      !('Notification' in window) ||
      Notification.permission !== 'granted' ||
      isIosNonStandalone() ||
      !('serviceWorker' in navigator)
    ) {
      return { skipped: true };
    }

    const normalizedUid = String(userUid || '');
    const meta = readPushSyncMeta();
    if (
      meta &&
      meta.userUid === normalizedUid &&
      Date.now() - Number(meta.syncedAt || 0) < PUSH_SYNC_TTL_MS
    ) {
      return { skipped: true, reason: 'throttled' };
    }

    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    const supported = await isSupported().catch(() => false);
    if (!supported) return { skipped: true };

    const registration =
      (await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js')) ||
      (await navigator.serviceWorker.register('/firebase-messaging-sw.js'));
    await navigator.serviceWorker.ready;

    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: cleanVapid,
      serviceWorkerRegistration: registration,
    });
    if (!token) return { skipped: true };

    await apiFetch('/api/reminders/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        token,
        guestId: getPersistentGuestId(),
        silentSync: true,
      }),
    });

    writePushSyncMeta(normalizedUid);
    return { ok: true };
  } catch {
    return { skipped: true };
  }
}

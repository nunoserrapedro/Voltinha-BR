/* eslint-disable no-undef */
// Firebase Cloud Messaging background service worker (temp domain: partiu-br.cloud.run)
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCUkniFUeelyy3E7efvlQFEuLTEDGkg_Mc',
  authDomain: 'voltinha-br-game.firebaseapp.com',
  projectId: 'voltinha-br-game',
  storageBucket: 'voltinha-br-game.firebasestorage.app',
  messagingSenderId: '271008024520',
  appId: '1:271008024520:web:0f8fd0e50cfdb9b17062fd',
});

const messaging = firebase.messaging();
const SITE_ORIGIN = self.location?.origin || 'https://partiu-br.cloud.run';

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || '🧭 Voltinha Brasil · Nova jornada disponível!';
  const body =
    payload?.notification?.body ||
    '7 perguntas sobre o Brasil, 30 segundos cada. Mantenha sua sequência viva hoje!';
  const targetUrl = payload?.data?.url || `${SITE_ORIGIN}/`;

  self.registration.showNotification(title, {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: targetUrl },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification?.data?.url || `${SITE_ORIGIN}/`;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(SITE_ORIGIN) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
      return undefined;
    })
  );
});

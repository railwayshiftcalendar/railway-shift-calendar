importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCIUrvFl1SLakU1oLoRxN_fuI_b6QmuPF0",
  authDomain: "railway-shift-calender.firebaseapp.com",
  projectId: "railway-shift-calender",
  storageBucket: "railway-shift-calender.firebasestorage.app",
  messagingSenderId: "235983272178",
  appId: "1:235983272178:web:9d180ba169b6d37c61786b"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notif = payload.notification || {};
  const data = payload.data || {};
  const title = notif.title || data.title || 'Railway Shift Calendar';
  const options = {
    body: notif.body || data.body || '',
    icon: notif.icon || '/icon-192.png?v=2',
    badge: '/favicon-32.png?v=2',
    data: {
      url: data.url || '/'
    }
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
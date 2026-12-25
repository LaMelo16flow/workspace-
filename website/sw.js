// Shows the agent's notifications. It keeps no copies of the app.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => { let d = {}; try { d = e.data.json() } catch {} e.waitUntil(self.registration.showNotification(String(d.title || 'My workplace').slice(0, 80), { body: String(d.body || '').slice(0, 200), tag: String(d.tag || 'agent') })) });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./index.html#projects'))) });

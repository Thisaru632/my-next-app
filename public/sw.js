/* eslint-disable no-restricted-globals */
// Senu Cabs & Tours — Staff Portal Web Push Service Worker

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
    let payload = {};
    try {
        payload = event.data ? event.data.json() : {};
    } catch (_) {
        payload = {
            notification: {
                title: 'New Booking Lead!',
                body: event.data ? event.data.text() : 'A new booking lead has arrived.',
                url: '/staff/leads',
            },
        };
    }

    event.waitUntil(
        (async () => {
            const windowClients = await self.clients.matchAll({
                type: 'window',
                includeUncontrolled: true,
            });

            let hasVisibleStaffTab = false;
            for (const client of windowClients) {
                try {
                    client.postMessage({
                        type: 'SENU_PUSH_EVENT',
                        payload,
                    });
                    if (client.visibilityState === 'visible' && client.url.includes('/staff')) {
                        hasVisibleStaffTab = true;
                    }
                } catch (_) {}
            }

            // Show OS/browser desktop notification when no staff tab is currently visible
            // (When a staff tab IS visible, BookingNotification.tsx shows the in-app banner + Mixkit sound)
            if (payload.notification && !hasVisibleStaffTab) {
                const { title, body, url, tag } = payload.notification;
                await self.registration.showNotification(title || 'New Booking Lead!', {
                    body: body || 'A new booking lead has arrived.',
                    icon: '/favicon.ico',
                    badge: '/favicon.ico',
                    tag: tag || 'senu-staff-notification',
                    renotify: true,
                    requireInteraction: payload.eventName === 'booking.created',
                    data: { url: url || '/staff/leads' },
                });
            }
        })()
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetPath = (event.notification.data && event.notification.data.url) || '/staff/leads';
    const targetUrl = new URL(targetPath, self.location.origin).href;

    event.waitUntil(
        (async () => {
            const windowClients = await self.clients.matchAll({
                type: 'window',
                includeUncontrolled: true,
            });

            for (const client of windowClients) {
                if (client.url.includes('/staff') && 'focus' in client) {
                    await client.focus();
                    if ('navigate' in client) {
                        await client.navigate(targetUrl).catch(() => {});
                    }
                    return;
                }
            }

            if (self.clients.openWindow) {
                await self.clients.openWindow(targetUrl);
            }
        })()
    );
});

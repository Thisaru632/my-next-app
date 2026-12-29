/* Senu Cabs & Tours - Staff Real-Time Web Push Service Worker */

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
        payload = { event: 'unknown' };
    }

    const work = (async () => {
        // 1. Forward immediately to all open staff portal tabs (including minimized tabs)
        const windowClients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
        });

        for (const client of windowClients) {
            try {
                client.postMessage({
                    type: 'SENU_STAFF_PUSH',
                    payload,
                });
            } catch (_) {}
        }

        // 2. If all unpicked leads have been picked, close any lingering desktop lead notification
        if (
            payload.event === 'booking.updated' &&
            payload.counts &&
            typeof payload.counts.unpickedLeadsCount === 'number' &&
            payload.counts.unpickedLeadsCount === 0
        ) {
            try {
                const existing = await self.registration.getNotifications({ tag: 'senu-new-lead' });
                existing.forEach((n) => n.close());
            } catch (_) {}
            return;
        }

        // 3. Show native desktop notification when a new booking lead arrives
        if (payload.event === 'booking.created') {
            const booking = payload.booking || {};
            const customerName = booking.name || 'A customer';
            const vehicle = booking.vehicleName ? ` (${booking.vehicleName})` : '';
            const title = 'New Booking Lead!';
            const body = `${customerName}${vehicle} has just requested a booking.`;

            await self.registration.showNotification(title, {
                body,
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                tag: 'senu-new-lead',
                renotify: true,
                requireInteraction: true,
                data: { url: '/staff/leads' },
            });
        }
    })();

    event.waitUntil(work);
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = (event.notification.data && event.notification.data.url) || '/staff/leads';

    event.waitUntil(
        (async () => {
            const windowClients = await self.clients.matchAll({
                type: 'window',
                includeUncontrolled: true,
            });

            for (const client of windowClients) {
                if (client.url.includes('/staff') && 'focus' in client) {
                    await client.focus();
                    if ('navigate' in client && !client.url.includes('/staff/leads')) {
                        try {
                            await client.navigate(targetUrl);
                        } catch (_) {}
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

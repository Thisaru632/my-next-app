'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { API_ENDPOINTS } from '@/config/api';

export interface StaffPollLatestBooking {
    _id: string;
    customId?: string;
    name?: string;
    telephone?: string;
    vehicleName?: string;
    pickupLocation?: string;
    dropoffLocation?: string;
    tripType?: string;
    createdAt?: string;
}

export type RealtimeStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'failed';

interface StaffCountsPayload {
    notifications?: {
        bookings?: number;
        contacts?: number;
        total?: number;
    };
    pendingRegCount?: number;
    unpickedLeadsCount?: number;
}

interface StaffPollContextValue {
    notificationCount: number;
    pendingRegCount: number;
    unpickedLeadsCount: number;
    latestBookings: StaffPollLatestBooking[];
    realtimeStatus: RealtimeStatus;
    onlineStaffIds: Set<string>;
    refreshNow: () => Promise<void>;
    setNotificationCountLocal: (count: number) => void;
}

const StaffPollContext = createContext<StaffPollContextValue>({
    notificationCount: 0,
    pendingRegCount: 0,
    unpickedLeadsCount: 0,
    latestBookings: [],
    realtimeStatus: 'idle',
    onlineStaffIds: new Set(),
    refreshNow: async () => {},
    setNotificationCountLocal: () => {},
});

export function useStaffPoll() {
    return useContext(StaffPollContext);
}

const BROADCAST_CHANNEL_NAME = 'senu-staff-realtime-sync';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
    for (let i = 0; i < rawData.length; i++) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export function StaffPollProvider({
    enabled,
    children,
}: {
    enabled: boolean;
    children: React.ReactNode;
}) {
    const [notificationCount, setNotificationCount] = useState(0);
    const [pendingRegCount, setPendingRegCount] = useState(0);
    const [unpickedLeadsCount, setUnpickedLeadsCount] = useState(0);
    const [latestBookings, setLatestBookings] = useState<StaffPollLatestBooking[]>([]);
    const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('idle');
    const [onlineStaffIds] = useState<Set<string>>(new Set());

    const inFlightRef = useRef<boolean>(false);
    const seenEventIdsRef = useRef<Set<string>>(new Set());
    const broadcastRef = useRef<BroadcastChannel | null>(null);

    const applyCounts = useCallback((counts?: StaffCountsPayload) => {
        if (!counts) return;
        if (counts.notifications && typeof counts.notifications.total === 'number') {
            setNotificationCount(counts.notifications.total);
        }
        if (typeof counts.pendingRegCount === 'number') {
            setPendingRegCount(counts.pendingRegCount);
        }
        if (typeof counts.unpickedLeadsCount === 'number') {
            setUnpickedLeadsCount(counts.unpickedLeadsCount);
        }
    }, []);

    const prependBooking = useCallback((booking?: StaffPollLatestBooking) => {
        if (!booking || !booking._id) return;
        setLatestBookings((prev) => {
            if (prev.some((b) => b._id === booking._id)) {
                return prev;
            }
            return [booking, ...prev].slice(0, 10);
        });
    }, []);

    /**
     * Hydrates authoritative state from MongoDB (used ONLY on initial mount,
     * reconnect after offline, or explicit manual refreshNow).
     */
    const hydrateSnapshot = useCallback(async () => {
        if (!enabled || inFlightRef.current) return;
        inFlightRef.current = true;
        try {
            const token = typeof window !== 'undefined' ? localStorage.getItem('staffToken') : null;
            if (!token) return;

            const res = await fetch(`${API_ENDPOINTS.AUTH}/staff-snapshot`, {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (res.ok) {
                const data = await res.json();
                applyCounts(data);
                if (Array.isArray(data.latestBookings)) {
                    setLatestBookings(data.latestBookings);
                }
            }
        } catch (err) {
            if (err instanceof TypeError && err.message === 'Failed to fetch') return;
            console.warn('[WebPush] Snapshot hydration failed:', err);
        } finally {
            inFlightRef.current = false;
        }
    }, [enabled, applyCounts]);

    const refreshNow = useCallback(async () => {
        await hydrateSnapshot();
    }, [hydrateSnapshot]);

    const setNotificationCountLocal = useCallback((count: number) => {
        setNotificationCount(count);
        try {
            broadcastRef.current?.postMessage({
                type: 'set_notification_count',
                count,
            });
        } catch (_) {}
    }, []);

    // Cross-tab BroadcastChannel sync (keeps sibling tabs consistent without extra API calls)
    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;

        const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        broadcastRef.current = bc;

        bc.onmessage = (evt) => {
            const msg = evt.data;
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'set_notification_count' && typeof msg.count === 'number') {
                setNotificationCount(msg.count);
            } else if (msg.type === 'counts' && msg.counts) {
                applyCounts(msg.counts);
            }
        };

        return () => {
            bc.close();
            broadcastRef.current = null;
        };
    }, [enabled, applyCounts]);

    // Main lifecycle: 1) Initial hydration from MongoDB, 2) Browser Web Push via Service Worker (zero polling, zero Ably)
    useEffect(() => {
        if (!enabled || typeof window === 'undefined') {
            setRealtimeStatus('idle');
            return;
        }

        let isMounted = true;

        // 1. Initial hydration from MongoDB (once on mount)
        hydrateSnapshot();

        // 2. Listen for push events forwarded by /sw.js
        const handleServiceWorkerMessage = (event: MessageEvent) => {
            if (!isMounted) return;
            const data = event.data;
            if (!data || data.type !== 'SENU_PUSH_EVENT' || !data.payload) return;

            const payload = data.payload;
            const eventId = payload.eventId;

            if (eventId) {
                if (seenEventIdsRef.current.has(eventId)) return;
                seenEventIdsRef.current.add(eventId);
                if (seenEventIdsRef.current.size > 200) {
                    const first = seenEventIdsRef.current.values().next().value;
                    if (first) seenEventIdsRef.current.delete(first);
                }
            }

            if (payload.counts) {
                applyCounts(payload.counts);
                try {
                    broadcastRef.current?.postMessage({
                        type: 'counts',
                        counts: payload.counts,
                    });
                } catch (_) {}
            }

            // Only booking.created pushes to latestBookings (triggers BookingNotification banner + sound)
            if (payload.eventName === 'booking.created' && payload.booking) {
                prependBooking(payload.booking);
            }
        };

        const hasServiceWorker = 'serviceWorker' in navigator;
        if (hasServiceWorker) {
            navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);
        }

        // 3. Register Service Worker and subscribe to Browser Web Push
        const setupWebPush = async () => {
            if (!hasServiceWorker || !('PushManager' in window) || !('Notification' in window)) {
                if (isMounted) setRealtimeStatus('disconnected');
                return;
            }

            const token = localStorage.getItem('staffToken');
            if (!token) {
                if (isMounted) setRealtimeStatus('failed');
                return;
            }

            if (isMounted) setRealtimeStatus('connecting');

            try {
                const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
                await navigator.serviceWorker.ready;

                let permission = Notification.permission;
                if (permission === 'default') {
                    permission = await Notification.requestPermission();
                }

                if (permission !== 'granted') {
                    if (isMounted) setRealtimeStatus('disconnected');
                    return;
                }

                // Fetch VAPID public key from backend
                const keyRes = await fetch(`${API_ENDPOINTS.AUTH}/push-public-key`, {
                    method: 'GET',
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (!keyRes.ok) {
                    if (isMounted) setRealtimeStatus('failed');
                    return;
                }

                const { publicKey } = await keyRes.json();
                if (!publicKey) {
                    if (isMounted) setRealtimeStatus('failed');
                    return;
                }

                let subscription = await registration.pushManager.getSubscription();
                if (!subscription) {
                    subscription = await registration.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: urlBase64ToUint8Array(publicKey),
                    });
                }

                // Register/refresh subscription on backend (upsert by endpoint)
                const subRes = await fetch(`${API_ENDPOINTS.AUTH}/push-subscribe`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({ subscription: subscription.toJSON() }),
                });

                if (isMounted) {
                    setRealtimeStatus(subRes.ok ? 'connected' : 'failed');
                }
            } catch (err: any) {
                console.warn('[WebPush] Subscription setup failed:', err?.message || err);
                if (isMounted) setRealtimeStatus('failed');
            }
        };

        setupWebPush();

        // Reconcile once when browser regains internet connectivity
        const handleOnline = () => {
            if (!isMounted) return;
            hydrateSnapshot();
        };

        window.addEventListener('online', handleOnline);

        return () => {
            isMounted = false;
            window.removeEventListener('online', handleOnline);
            if (hasServiceWorker) {
                navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage);
            }
        };
    }, [enabled, hydrateSnapshot, applyCounts, prependBooking]);

    return (
        <StaffPollContext.Provider
            value={{
                notificationCount,
                pendingRegCount,
                unpickedLeadsCount,
                latestBookings,
                realtimeStatus,
                onlineStaffIds,
                refreshNow,
                setNotificationCountLocal,
            }}
        >
            {children}
        </StaffPollContext.Provider>
    );
}

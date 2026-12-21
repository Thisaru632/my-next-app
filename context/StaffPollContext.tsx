'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import * as Ably from 'ably';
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

const STAFF_CHANNEL = process.env.NEXT_PUBLIC_ABLY_STAFF_CHANNEL || 'senu-staff-notifications';
const BROADCAST_CHANNEL_NAME = 'senu-staff-realtime-sync';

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
    const [onlineStaffIds, setOnlineStaffIds] = useState<Set<string>>(new Set());

    const inFlightRef = useRef<boolean>(false);
    const seenEventIdsRef = useRef<Set<string>>(new Set());
    const broadcastRef = useRef<BroadcastChannel | null>(null);
    const hasConnectedOnceRef = useRef<boolean>(false);
    const needsReconcileRef = useRef<boolean>(false);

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
     * after reconnect recovery, or explicit manual refreshNow).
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
            console.warn('[Realtime] Snapshot hydration failed:', err);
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

    // Main lifecycle: 1) Initial hydration from MongoDB, 2) Ably Realtime subscription + Presence
    useEffect(() => {
        if (!enabled) {
            setRealtimeStatus('idle');
            return;
        }

        let isMounted = true;
        let realtimeClient: Ably.Realtime | null = null;
        let channel: Ably.RealtimeChannel | null = null;

        // 1. Initial hydration from MongoDB (once on mount)
        hydrateSnapshot();

        // 2. Establish authenticated Ably Realtime connection
        const token = typeof window !== 'undefined' ? localStorage.getItem('staffToken') : null;
        if (!token) {
            setRealtimeStatus('failed');
            return;
        }

        let staffProfile: { _id?: string; id?: string; email?: string; username?: string; fullName?: string } = {};
        try {
            const userStr = localStorage.getItem('staffUser');
            if (userStr) {
                staffProfile = JSON.parse(userStr);
            }
        } catch (_) {}

        setRealtimeStatus('connecting');

        try {
            realtimeClient = new Ably.Realtime({
                authUrl: `${API_ENDPOINTS.AUTH}/ably-token`,
                authMethod: 'GET',
                authHeaders: {
                    Authorization: `Bearer ${token}`,
                },
                echoMessages: false,
                disconnectedRetryTimeout: 15000,
                suspendedRetryTimeout: 30000,
            });

            const syncPresenceMembers = async () => {
                if (!channel || !isMounted) return;
                try {
                    const members = await channel.presence.get();
                    if (!isMounted) return;
                    const nextSet = new Set<string>();
                    for (const m of members) {
                        if (m.clientId) nextSet.add(String(m.clientId).toLowerCase());
                        if (m.data?.staffId) nextSet.add(String(m.data.staffId).toLowerCase());
                        if (m.data?.email) nextSet.add(String(m.data.email).toLowerCase());
                        if (m.data?.username) nextSet.add(String(m.data.username).toLowerCase());
                    }
                    setOnlineStaffIds(nextSet);
                } catch (_) {}
            };

            realtimeClient.connection.on('connected', () => {
                if (!isMounted) return;
                setRealtimeStatus('connected');

                // Reconcile state with MongoDB if recovering from a disconnect
                if (hasConnectedOnceRef.current && needsReconcileRef.current) {
                    needsReconcileRef.current = false;
                    hydrateSnapshot();
                }
                hasConnectedOnceRef.current = true;

                // Enter Ably Presence so staff online/offline status stays live without 60s polling
                if (channel) {
                    channel.presence
                        .enter({
                            staffId: staffProfile._id || staffProfile.id || undefined,
                            email: staffProfile.email || undefined,
                            username: staffProfile.username || undefined,
                            fullName: staffProfile.fullName || undefined,
                        })
                        .then(() => syncPresenceMembers())
                        .catch((err) => {
                            console.warn('[Realtime] Presence enter failed:', err?.message || err);
                        });
                }
            });

            realtimeClient.connection.on('disconnected', () => {
                if (!isMounted) return;
                needsReconcileRef.current = true;
                setRealtimeStatus('disconnected');
            });

            realtimeClient.connection.on('suspended', () => {
                if (!isMounted) return;
                needsReconcileRef.current = true;
                setRealtimeStatus('disconnected');
            });

            realtimeClient.connection.on('failed', (stateChange) => {
                if (!isMounted) return;
                needsReconcileRef.current = true;
                setRealtimeStatus('failed');
                console.warn(
                    '[Realtime] Ably connection failed (no fallback polling will start):',
                    stateChange?.reason?.message || stateChange?.reason
                );
            });

            channel = realtimeClient.channels.get(STAFF_CHANNEL);

            const handleMessage = (message: Ably.InboundMessage) => {
                if (!isMounted) return;
                const payload = message.data || {};
                const eventId = payload.eventId || message.id;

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
                }

                // Only booking.created pushes to latestBookings (never contact.created!)
                if (message.name === 'booking.created' && payload.booking) {
                    prependBooking(payload.booking);
                }
            };

            channel.subscribe('booking.created', handleMessage);
            channel.subscribe('booking.updated', handleMessage);
            channel.subscribe('contact.created', handleMessage);
            channel.subscribe('contact.updated', handleMessage);
            channel.subscribe('notifications.cleared', handleMessage);
            channel.subscribe('vehicle-registration.updated', handleMessage);

            channel.presence.subscribe(['enter', 'leave', 'present', 'update'], () => {
                syncPresenceMembers();
            });
        } catch (err: any) {
            console.warn('[Realtime] Failed to initialize Ably client:', err?.message || err);
            setRealtimeStatus('failed');
        }

        // Reconcile once when browser regains internet connectivity
        const handleOnline = () => {
            if (!isMounted) return;
            hydrateSnapshot();
            if (realtimeClient && realtimeClient.connection.state !== 'connected') {
                try {
                    realtimeClient.connect();
                } catch (_) {}
            }
        };

        window.addEventListener('online', handleOnline);

        return () => {
            isMounted = false;
            window.removeEventListener('online', handleOnline);
            if (channel) {
                try {
                    channel.presence.leave().catch(() => {});
                    channel.presence.unsubscribe();
                    channel.unsubscribe();
                } catch (_) {}
            }
            if (realtimeClient) {
                try {
                    realtimeClient.close();
                } catch (_) {}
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

'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import Ably from 'ably';
import { API_ENDPOINTS } from '@/config/api';

export interface LatestBookingItem {
    _id: string;
    customId?: string;
    name: string;
    telephone?: string;
    vehicleName?: string;
    pickupLocation?: string;
    dropoffLocation?: string;
    tripType?: string;
    createdAt?: string;
}

export type RealtimeStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'unavailable';

interface StaffCountsPayload {
    notifications?: {
        bookings?: number;
        contacts?: number;
        total?: number;
    };
    pendingRegistrations?: number;
    unpickedLeads?: number;
}

interface StaffPollContextValue {
    notificationCount: number;
    pendingRegCount: number;
    unpickedLeadsCount: number;
    latestBookings: LatestBookingItem[];
    realtimeStatus: RealtimeStatus;
    refreshNow: () => Promise<void>;
    setNotificationCountLocal: (count: number) => void;
}

const STAFF_NOTIFICATIONS_CHANNEL = 'staff-notifications';
const BROADCAST_CHANNEL_NAME = 'senu-staff-realtime';

const StaffPollContext = createContext<StaffPollContextValue>({
    notificationCount: 0,
    pendingRegCount: 0,
    unpickedLeadsCount: 0,
    latestBookings: [],
    realtimeStatus: 'idle',
    refreshNow: async () => {},
    setNotificationCountLocal: () => {},
});

export function useStaffPoll() {
    return useContext(StaffPollContext);
}

interface StaffPollProviderProps {
    enabled: boolean;
    children: ReactNode;
}

export function StaffPollProvider({ enabled, children }: StaffPollProviderProps) {
    const [notificationCount, setNotificationCount] = useState(0);
    const [pendingRegCount, setPendingRegCount] = useState(0);
    const [unpickedLeadsCount, setUnpickedLeadsCount] = useState(0);
    const [latestBookings, setLatestBookings] = useState<LatestBookingItem[]>([]);
    const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('idle');

    const inFlightHydrationRef = useRef<Promise<void> | null>(null);
    const wasDisconnectedRef = useRef(false);
    const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

    const applyCounts = useCallback((counts?: StaffCountsPayload) => {
        if (!counts) return;
        if (typeof counts.notifications?.total === 'number') {
            setNotificationCount(counts.notifications.total);
        }
        if (typeof counts.pendingRegistrations === 'number') {
            setPendingRegCount(counts.pendingRegistrations);
        }
        if (typeof counts.unpickedLeads === 'number') {
            setUnpickedLeadsCount(counts.unpickedLeads);
        }
    }, []);

    const prependLatestBooking = useCallback((booking?: LatestBookingItem) => {
        if (!booking || !booking._id) return;
        setLatestBookings((prev) => {
            const filtered = prev.filter((item) => item._id !== booking._id);
            return [booking, ...filtered].slice(0, 10);
        });
    }, []);

    /**
     * One-shot hydration from MongoDB via backend API.
     * Used ONLY on initial mount, manual refreshNow(), and reconnect reconciliation — never polled on a timer.
     */
    const hydrateSummary = useCallback(async () => {
        if (!enabled) return;
        if (inFlightHydrationRef.current) {
            return inFlightHydrationRef.current;
        }

        const run = (async () => {
            try {
                const token = localStorage.getItem('staffToken');
                const headers: Record<string, string> = {};
                if (token) {
                    headers.Authorization = `Bearer ${token}`;
                }

                const res = await fetch(`${API_ENDPOINTS.AUTH}/staff-summary`, {
                    method: 'GET',
                    headers,
                });

                if (res.ok) {
                    const data = await res.json();
                    applyCounts(data);
                    if (Array.isArray(data.latestBookings)) {
                        setLatestBookings(data.latestBookings);
                    }
                    return;
                }

                // Graceful one-shot fallback if backend has not yet deployed /staff-summary
                if (res.status === 404) {
                    const [notifRes, pendingRes, unpickedRes, latestRes] = await Promise.all([
                        fetch(`${API_ENDPOINTS.AUTH}/notifications/count`).catch(() => null),
                        fetch(`${API_ENDPOINTS.VEHICLE_REGISTRATIONS}/pending-count`).catch(() => null),
                        fetch(`${API_ENDPOINTS.BOOKINGS}/unpicked-count`).catch(() => null),
                        fetch(`${API_ENDPOINTS.BOOKINGS}/latest`).catch(() => null),
                    ]);

                    if (notifRes?.ok) {
                        const d = await notifRes.json();
                        setNotificationCount(d.total || 0);
                    }
                    if (pendingRes?.ok) {
                        const d = await pendingRes.json();
                        setPendingRegCount(d.count || 0);
                    }
                    if (unpickedRes?.ok) {
                        const d = await unpickedRes.json();
                        setUnpickedLeadsCount(d.count || 0);
                    }
                    if (latestRes?.ok) {
                        const d = await latestRes.json();
                        if (Array.isArray(d)) setLatestBookings(d);
                    }
                }
            } catch (err) {
                if (err instanceof TypeError && err.message === 'Failed to fetch') return;
                console.error('[StaffRealtime] Failed to hydrate initial summary:', err);
            } finally {
                inFlightHydrationRef.current = null;
            }
        })();

        inFlightHydrationRef.current = run;
        return run;
    }, [enabled, applyCounts]);

    const setNotificationCountLocal = useCallback((count: number) => {
        setNotificationCount(count);
        try {
            broadcastChannelRef.current?.postMessage({
                type: 'notification-count',
                count,
            });
        } catch {
            // Ignore BroadcastChannel errors
        }
    }, []);

    const refreshNow = useCallback(async () => {
        await hydrateSummary();
    }, [hydrateSummary]);

    // Cross-tab BroadcastChannel coordination (keeps sibling tabs consistent immediately)
    useEffect(() => {
        if (!enabled || typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
            return;
        }

        const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        broadcastChannelRef.current = bc;

        bc.onmessage = (event: MessageEvent) => {
            const msg = event.data;
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'notification-count' && typeof msg.count === 'number') {
                setNotificationCount(msg.count);
            } else if (msg.type === 'counts-sync' && msg.counts) {
                applyCounts(msg.counts);
            }
        };

        return () => {
            bc.close();
            if (broadcastChannelRef.current === bc) {
                broadcastChannelRef.current = null;
            }
        };
    }, [enabled, applyCounts]);

    // Initial hydration + Ably Real-Time subscription + reconnect reconciliation (ZERO recurring polling)
    useEffect(() => {
        if (!enabled) {
            setRealtimeStatus('idle');
            return;
        }

        let isDisposed = false;
        let realtimeClient: Ably.Realtime | null = null;
        let staffChannel: Ably.RealtimeChannel | null = null;

        // 1. One-shot initial state hydration from MongoDB
        hydrateSummary();

        // 2. Connect to Ably using JWT-authenticated backend token endpoint
        const token = localStorage.getItem('staffToken');
        if (!token) {
            setRealtimeStatus('unavailable');
            return;
        }

        setRealtimeStatus('connecting');

        realtimeClient = new Ably.Realtime({
            autoConnect: true,
            authCallback: async (_tokenParams, callback) => {
                try {
                    const currentToken = localStorage.getItem('staffToken');
                    if (!currentToken) {
                        callback('No staff authentication token available', null);
                        return;
                    }

                    const res = await fetch(`${API_ENDPOINTS.AUTH}/ably-token`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${currentToken}`,
                        },
                    });

                    if (!res.ok) {
                        const errBody = await res.json().catch(() => ({}));
                        const message = errBody.message || `Ably token request failed (${res.status})`;
                        if (res.status === 503) {
                            console.warn('[StaffRealtime]', message);
                        } else {
                            console.error('[StaffRealtime]', message);
                        }
                        if (!isDisposed) {
                            setRealtimeStatus('unavailable');
                        }
                        callback(message, null);
                        return;
                    }

                    const tokenRequest = await res.json();
                    callback(null, tokenRequest);
                } catch (err: any) {
                    const message = err?.message || 'Unable to reach Ably token endpoint';
                    console.error('[StaffRealtime] Auth callback error:', message);
                    if (!isDisposed) {
                        setRealtimeStatus('disconnected');
                    }
                    callback(message, null);
                }
            },
        });

        realtimeClient.connection.on('connecting', () => {
            if (!isDisposed) setRealtimeStatus('connecting');
        });

        realtimeClient.connection.on('connected', () => {
            if (isDisposed) return;
            setRealtimeStatus('connected');

            // Reconcile state with MongoDB after any disconnection so zero notifications are missed
            if (wasDisconnectedRef.current) {
                wasDisconnectedRef.current = false;
                hydrateSummary();
            }

            // Enter Ably Presence so online/offline staff status works without 60s heartbeat polling
            if (staffChannel) {
                try {
                    const userStr = localStorage.getItem('staffUser');
                    const user = userStr ? JSON.parse(userStr) : {};
                    staffChannel.presence.enter({
                        email: user.email || '',
                        username: user.username || '',
                        fullName: user.fullName || '',
                    }).catch(() => {});
                } catch {
                    staffChannel.presence.enter({}).catch(() => {});
                }
            }
        });

        realtimeClient.connection.on('disconnected', () => {
            if (isDisposed) return;
            wasDisconnectedRef.current = true;
            setRealtimeStatus('disconnected');
        });

        realtimeClient.connection.on('suspended', () => {
            if (isDisposed) return;
            wasDisconnectedRef.current = true;
            setRealtimeStatus('disconnected');
        });

        realtimeClient.connection.on('failed', (stateChange) => {
            if (isDisposed) return;
            console.error('[StaffRealtime] Connection failed:', stateChange?.reason?.message || 'Unknown error');
            setRealtimeStatus('unavailable');
        });

        staffChannel = realtimeClient.channels.get(STAFF_NOTIFICATIONS_CHANNEL);

        const handleBookingCreated = (message: Ably.InboundMessage) => {
            if (isDisposed) return;
            const data = message.data || {};
            if (data.counts) {
                applyCounts(data.counts);
            }
            if (data.booking) {
                prependLatestBooking(data.booking);
            }
        };

        const handleCountsEvent = (message: Ably.InboundMessage) => {
            if (isDisposed) return;
            const data = message.data || {};
            if (data.counts) {
                applyCounts(data.counts);
            }
        };

        const handleMarkedAllRead = (message: Ably.InboundMessage) => {
            if (isDisposed) return;
            const data = message.data || {};
            if (data.counts) {
                applyCounts(data.counts);
            } else {
                setNotificationCount(0);
            }
        };

        staffChannel.subscribe('booking:created', handleBookingCreated);
        staffChannel.subscribe('booking:updated', handleCountsEvent);
        staffChannel.subscribe('booking:deleted', handleCountsEvent);
        staffChannel.subscribe('contact:created', handleCountsEvent);
        staffChannel.subscribe('contact:updated', handleCountsEvent);
        staffChannel.subscribe('contact:deleted', handleCountsEvent);
        staffChannel.subscribe('registration:updated', handleCountsEvent);
        staffChannel.subscribe('notifications:marked-all-read', handleMarkedAllRead);

        // Browser network recovery listeners
        const handleOffline = () => {
            wasDisconnectedRef.current = true;
            if (!isDisposed) setRealtimeStatus('disconnected');
        };

        const handleOnline = () => {
            if (isDisposed) return;
            if (wasDisconnectedRef.current) {
                hydrateSummary();
            }
            if (realtimeClient && realtimeClient.connection.state !== 'connected') {
                realtimeClient.connect();
            }
        };

        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);

        return () => {
            isDisposed = true;
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);

            if (staffChannel) {
                try {
                    staffChannel.presence.leave().catch(() => {});
                    staffChannel.unsubscribe();
                } catch {
                    // Ignore cleanup errors
                }
            }
            if (realtimeClient) {
                try {
                    realtimeClient.close();
                } catch {
                    // Ignore cleanup errors
                }
            }
        };
    }, [enabled, hydrateSummary, applyCounts, prependLatestBooking]);

    return (
        <StaffPollContext.Provider
            value={{
                notificationCount,
                pendingRegCount,
                unpickedLeadsCount,
                latestBookings,
                realtimeStatus,
                refreshNow,
                setNotificationCountLocal,
            }}
        >
            {children}
        </StaffPollContext.Provider>
    );
}

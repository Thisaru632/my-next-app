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

interface StaffPollContextValue {
    notificationCount: number;
    pendingRegCount: number;
    unpickedLeadsCount: number;
    latestBookings: StaffPollLatestBooking[];
    refreshNow: () => Promise<void>;
    setNotificationCountLocal: (count: number) => void;
}

const StaffPollContext = createContext<StaffPollContextValue>({
    notificationCount: 0,
    pendingRegCount: 0,
    unpickedLeadsCount: 0,
    latestBookings: [],
    refreshNow: async () => {},
    setNotificationCountLocal: () => {},
});

export function useStaffPoll() {
    return useContext(StaffPollContext);
}

const POLL_INTERVAL_MS = 60000;
const FOCUS_DEBOUNCE_MS = 10000;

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

    const lastPollAtRef = useRef<number>(0);
    const inFlightRef = useRef<boolean>(false);

    const runLegacyFallback = useCallback(async (email?: string, username?: string, includeCounts = true) => {
        if (email || username) {
            fetch(`${API_ENDPOINTS.AUTH}/heartbeat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, username }),
            }).catch(() => {});
        }
        if (!includeCounts) return;

        const [notifRes, regRes, leadsRes, latestRes] = await Promise.all([
            fetch(`${API_ENDPOINTS.AUTH}/notifications/count`).catch(() => null),
            fetch(`${API_ENDPOINTS.VEHICLE_REGISTRATIONS}/pending-count`).catch(() => null),
            fetch(`${API_ENDPOINTS.BOOKINGS}/unpicked-count`).catch(() => null),
            fetch(`${API_ENDPOINTS.BOOKINGS}/latest`).catch(() => null),
        ]);

        if (notifRes && notifRes.ok) {
            const d = await notifRes.json().catch(() => null);
            if (d && typeof d.total === 'number') setNotificationCount(d.total);
        }
        if (regRes && regRes.ok) {
            const d = await regRes.json().catch(() => null);
            if (d && typeof d.count === 'number') setPendingRegCount(d.count);
        }
        if (leadsRes && leadsRes.ok) {
            const d = await leadsRes.json().catch(() => null);
            if (d && typeof d.count === 'number') setUnpickedLeadsCount(d.count);
        }
        if (latestRes && latestRes.ok) {
            const d = await latestRes.json().catch(() => null);
            if (Array.isArray(d)) setLatestBookings(d);
        }
    }, []);

    const executePoll = useCallback(async (forceCounts = false) => {
        if (!enabled || inFlightRef.current) return;
        inFlightRef.current = true;
        try {
            let email: string | undefined;
            let username: string | undefined;
            try {
                const userStr = localStorage.getItem('staffUser');
                if (userStr) {
                    const user = JSON.parse(userStr);
                    email = user.email;
                    username = user.username;
                }
            } catch (_) {}

            const isVisible = typeof document === 'undefined' || !document.hidden;
            const includeCounts = forceCounts || isVisible;

            const res = await fetch(`${API_ENDPOINTS.AUTH}/staff-poll`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, username, includeCounts }),
            });

            if (res.status === 404) {
                await runLegacyFallback(email, username, includeCounts);
                lastPollAtRef.current = Date.now();
                return;
            }

            if (res.ok) {
                const data = await res.json();
                if (includeCounts) {
                    if (data.notifications && typeof data.notifications.total === 'number') {
                        setNotificationCount(data.notifications.total);
                    }
                    if (typeof data.pendingRegCount === 'number') {
                        setPendingRegCount(data.pendingRegCount);
                    }
                    if (typeof data.unpickedLeadsCount === 'number') {
                        setUnpickedLeadsCount(data.unpickedLeadsCount);
                    }
                    if (Array.isArray(data.latestBookings)) {
                        setLatestBookings(data.latestBookings);
                    }
                }
                lastPollAtRef.current = Date.now();
            }
        } catch (err) {
            if (err instanceof TypeError && err.message === 'Failed to fetch') return;
        } finally {
            inFlightRef.current = false;
        }
    }, [enabled, runLegacyFallback]);

    const refreshNow = useCallback(async () => {
        await executePoll(true);
    }, [executePoll]);

    useEffect(() => {
        if (!enabled) return;

        // Initial poll on mount
        executePoll(true);

        const handleVisibilityChange = () => {
            if (!document.hidden && Date.now() - lastPollAtRef.current >= FOCUS_DEBOUNCE_MS) {
                executePoll(true);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        const interval = setInterval(() => executePoll(false), POLL_INTERVAL_MS);

        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [enabled, executePoll]);

    return (
        <StaffPollContext.Provider
            value={{
                notificationCount,
                pendingRegCount,
                unpickedLeadsCount,
                latestBookings,
                refreshNow,
                setNotificationCountLocal: setNotificationCount,
            }}
        >
            {children}
        </StaffPollContext.Provider>
    );
}

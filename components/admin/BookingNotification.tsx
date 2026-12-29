'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Snackbar, Alert, Button, Typography, Box } from '@mui/material';
import { useRouter } from 'next/navigation';
import { BookOnline as BookIcon } from '@mui/icons-material';
import { useStaffPoll } from '@/context/StaffPollContext';

const NOTIFICATION_SOUND_URL = '/mp3/WhatsApp%20Ptt%202026-12-29%20at%2010.15.39%20AM.ogg';
const ALARM_OWNER_KEY = 'senu_lead_alarm_owner';
const ALARM_HEARTBEAT_MS = 3000;
const ALARM_STALE_MS = 7000;
const BOOKING_ALERT_CHANNEL = 'senu-staff-booking-alert';

export default function BookingNotification() {
    const [open, setOpen] = useState(false);
    const [newBooking, setNewBooking] = useState<any>(null);
    const knownBookingIds = useRef<Set<string>>(new Set());
    const isFirstLoad = useRef(true);
    const tabIdRef = useRef<string>(`tab-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const alertChannelRef = useRef<BroadcastChannel | null>(null);
    const router = useRouter();
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const unpickedCountRef = useRef<number>(0);
    const isOwnerRef = useRef<boolean>(false);
    const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const { latestBookings, unpickedLeadsCount } = useStaffPoll();

    unpickedCountRef.current = unpickedLeadsCount;

    const releaseAlarmOwnership = useCallback(() => {
        if (heartbeatTimerRef.current) {
            clearInterval(heartbeatTimerRef.current);
            heartbeatTimerRef.current = null;
        }
        if (isOwnerRef.current) {
            isOwnerRef.current = false;
            try {
                const raw = localStorage.getItem(ALARM_OWNER_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed?.tabId === tabIdRef.current) {
                        localStorage.removeItem(ALARM_OWNER_KEY);
                    }
                }
            } catch (_) {}
        }
    }, []);

    const stopAlarm = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            try {
                audio.pause();
                audio.currentTime = 0;
            } catch (_) {}
        }
        releaseAlarmOwnership();
    }, [releaseAlarmOwnership]);

    const tryClaimAndPlayAlarm = useCallback(() => {
        if (unpickedCountRef.current <= 0) {
            stopAlarm();
            return;
        }

        const audio = audioRef.current;
        if (!audio) return;

        // Cross-tab leader election: ensure only ONE open tab plays the looping alert
        const now = Date.now();
        let canLead = true;
        try {
            const raw = localStorage.getItem(ALARM_OWNER_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (
                    parsed?.tabId &&
                    parsed.tabId !== tabIdRef.current &&
                    typeof parsed.ts === 'number' &&
                    now - parsed.ts < ALARM_STALE_MS
                ) {
                    canLead = false;
                }
            }
            if (canLead) {
                localStorage.setItem(
                    ALARM_OWNER_KEY,
                    JSON.stringify({ tabId: tabIdRef.current, ts: now })
                );
                isOwnerRef.current = true;
            }
        } catch (_) {}

        if (!canLead) return;

        audio.loop = true;
        if (audio.paused) {
            audio.play().catch((e) => {
                if (e?.name !== 'NotAllowedError') {
                    console.error('Audio play failed:', e);
                }
            });
        }

        if (!heartbeatTimerRef.current) {
            heartbeatTimerRef.current = setInterval(() => {
                if (unpickedCountRef.current <= 0) {
                    stopAlarm();
                    return;
                }
                try {
                    localStorage.setItem(
                        ALARM_OWNER_KEY,
                        JSON.stringify({ tabId: tabIdRef.current, ts: Date.now() })
                    );
                } catch (_) {}
            }, ALARM_HEARTBEAT_MS);
        }
    }, [stopAlarm]);

    // Initialize audio element, unlock autoplay on first user interaction, and clean up on unmount
    useEffect(() => {
        const audio = new Audio(NOTIFICATION_SOUND_URL);
        audio.loop = true;
        audio.preload = 'auto';
        audioRef.current = audio;

        const handleInteraction = () => {
            if (unpickedCountRef.current > 0) {
                tryClaimAndPlayAlarm();
            }
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('keydown', handleInteraction);

        if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel(BOOKING_ALERT_CHANNEL);
            alertChannelRef.current = bc;
            bc.onmessage = (evt) => {
                const msg = evt.data;
                if (msg?.type === 'booking_notified' && msg.bookingId && msg.sender !== tabIdRef.current) {
                    knownBookingIds.current.add(msg.bookingId);
                }
            };
        }

        const handleBeforeUnload = () => {
            releaseAlarmOwnership();
        };
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            alertChannelRef.current?.close();
            alertChannelRef.current = null;
            stopAlarm();
            audioRef.current = null;
        };
    }, [tryClaimAndPlayAlarm, stopAlarm, releaseAlarmOwnership]);

    // Loop custom sound whenever there is at least 1 unpicked lead; stop immediately when all leads are picked
    useEffect(() => {
        if (unpickedLeadsCount > 0) {
            tryClaimAndPlayAlarm();
        } else {
            stopAlarm();
        }
    }, [unpickedLeadsCount, tryClaimAndPlayAlarm, stopAlarm]);

    // Show "New Booking Lead!" banner when a brand-new booking arrives
    useEffect(() => {
        if (!latestBookings || latestBookings.length === 0) return;

        if (isFirstLoad.current) {
            latestBookings.forEach((b) => knownBookingIds.current.add(b._id));
            isFirstLoad.current = false;
            return;
        }

        const freshBookings = latestBookings.filter((b) => !knownBookingIds.current.has(b._id));
        if (freshBookings.length > 0) {
            const latest = freshBookings[0];
            freshBookings.forEach((b) => knownBookingIds.current.add(b._id));

            try {
                alertChannelRef.current?.postMessage({
                    type: 'booking_notified',
                    bookingId: latest._id,
                    sender: tabIdRef.current,
                });
            } catch (_) {}

            setNewBooking(latest);
            setOpen(true);

            // Also ensure alarm starts immediately on new lead arrival
            if (unpickedCountRef.current > 0) {
                tryClaimAndPlayAlarm();
            }
        }
    }, [latestBookings, tryClaimAndPlayAlarm]);

    const handleClose = () => {
        setOpen(false);
    };

    const handleViewLeads = () => {
        router.push('/staff/leads');
        setOpen(false);
    };

    return (
        <Snackbar
            open={open}
            autoHideDuration={10000}
            onClose={handleClose}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
            <Alert
                onClose={handleClose}
                severity="info"
                icon={<BookIcon />}
                sx={{
                    width: '100%',
                    borderRadius: '12px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
                    backgroundColor: '#ffffff',
                    color: '#1e293b',
                    border: '1px solid #e2e8f0',
                    '& .MuiAlert-icon': {
                        color: '#3b82f6',
                    },
                    '& .MuiAlert-message': {
                        width: '100%'
                    }
                }}
            >
                <Box sx={{ pr: 2 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                        New Booking Lead!
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1.5, color: '#64748b' }}>
                        {newBooking?.name} has just requested a booking.
                    </Typography>
                    <Button
                        size="small"
                        variant="contained"
                        onClick={handleViewLeads}
                        sx={{
                            textTransform: 'none',
                            borderRadius: '8px',
                            fontWeight: 600,
                            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        }}
                    >
                        View Details
                    </Button>
                </Box>
            </Alert>
        </Snackbar>
    );
}

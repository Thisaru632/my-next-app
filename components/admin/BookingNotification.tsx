'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Snackbar, Alert, Button, Typography, Box } from '@mui/material';
import { useRouter } from 'next/navigation';
import { BookOnline as BookIcon } from '@mui/icons-material';
import { useStaffPoll } from '@/context/StaffPollContext';

const NOTIFICATION_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';
const SOUND_CLAIM_STORAGE_KEY = 'senu_last_booking_sound_id';
const BOOKING_ALERT_CHANNEL = 'senu-staff-booking-alert';

export default function BookingNotification() {
    const [open, setOpen] = useState(false);
    const [newBooking, setNewBooking] = useState<any>(null);
    const knownBookingIds = useRef<Set<string>>(new Set());
    const isFirstLoad = useRef(true);
    const hasInteractedRef = useRef(false);
    const tabIdRef = useRef<string>(`tab-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const alertChannelRef = useRef<BroadcastChannel | null>(null);
    const router = useRouter();
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const { latestBookings } = useStaffPoll();

    useEffect(() => {
        const handleInteraction = () => {
            hasInteractedRef.current = true;
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
        };

        window.addEventListener('click', handleInteraction);
        window.addEventListener('keydown', handleInteraction);

        // Initialize audio
        audioRef.current = new Audio(NOTIFICATION_SOUND_URL);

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

        return () => {
            window.removeEventListener('click', handleInteraction);
            window.removeEventListener('keydown', handleInteraction);
            alertChannelRef.current?.close();
            alertChannelRef.current = null;
        };
    }, []);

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

            // Cross-tab deduplication: only one tab plays sound & claims this booking alert
            let shouldPlaySound = true;
            try {
                const lastClaimed = localStorage.getItem(SOUND_CLAIM_STORAGE_KEY);
                if (lastClaimed === latest._id) {
                    shouldPlaySound = false;
                } else {
                    localStorage.setItem(SOUND_CLAIM_STORAGE_KEY, latest._id);
                    alertChannelRef.current?.postMessage({
                        type: 'booking_notified',
                        bookingId: latest._id,
                        sender: tabIdRef.current,
                    });
                }
            } catch (_) {}

            setNewBooking(latest);
            setOpen(true);

            if (shouldPlaySound && audioRef.current && hasInteractedRef.current) {
                audioRef.current.play().catch(e => {
                    if (e.name !== 'NotAllowedError') {
                        console.error("Audio play failed:", e);
                    }
                });
            }
        }
    }, [latestBookings]);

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

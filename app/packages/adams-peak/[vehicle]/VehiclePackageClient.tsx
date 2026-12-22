'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { API_ENDPOINTS } from '@/config/api';
import { ADAMS_PEAK_PACKAGES, AdamsPeakVehicle } from '../vehicles';
import {
    ArrowLeft,
    Briefcase,
    Calendar,
    Car,
    CheckCircle2,
    Clock,
    Gauge,
    Loader2,
    MapPin,
    Mountain,
    Phone,
    Send,
    Snowflake,
    User,
    Users,
} from 'lucide-react';

const PHONE_REGEX = /^(?:\+94|0)?[0-9]{9,10}$/;

export default function VehiclePackageClient({ vehicle }: { vehicle: AdamsPeakVehicle }) {
    const [customerName, setCustomerName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [packageDate, setPackageDate] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const videoLayerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let targetX = 0;
        let targetY = 0;
        let currentX = 0;
        let currentY = 0;
        let scrollY = window.scrollY || 0;
        let rafId = 0;

        const handleMouseMove = (e: MouseEvent) => {
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetY = (e.clientY / window.innerHeight - 0.5) * 2;
        };

        const handleScroll = () => {
            scrollY = window.scrollY || 0;
        };

        const animate = () => {
            currentX += (targetX - currentX) * 0.06;
            currentY += (targetY - currentY) * 0.06;

            const scrollFactor = Math.min(scrollY / 1000, 1.5);
            const rotateY = currentX * 4.5;
            const rotateX = -currentY * 3.5;
            const translateX = -currentX * 18;
            const translateY = -currentY * 14 - scrollFactor * 28;
            const scale = 1.12 + scrollFactor * 0.06;

            if (videoLayerRef.current) {
                videoLayerRef.current.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px, 0px) scale(${scale.toFixed(3)})`;
            }

            rafId = window.requestAnimationFrame(animate);
        };

        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        window.addEventListener('scroll', handleScroll, { passive: true });
        rafId = window.requestAnimationFrame(animate);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('scroll', handleScroll);
            window.cancelAnimationFrame(rafId);
        };
    }, []);

    const todayStr = new Date().toISOString().split('T')[0];

    const handleVideoTimeUpdate = () => {
        const vid = videoRef.current;
        if (vid && vid.currentTime >= 22.8) {
            vid.currentTime = 0;
            vid.play().catch(() => {});
        }
    };

    const handleSendRequest = async (e: React.FormEvent) => {
        e.preventDefault();

        const trimmedName = customerName.trim();
        const cleanedPhone = phoneNumber.replace(/[\s-]/g, '');

        if (!trimmedName) {
            setSubmitError('Please enter your name.');
            return;
        }
        if (!cleanedPhone || !PHONE_REGEX.test(cleanedPhone)) {
            setSubmitError('Please enter a valid phone number (e.g. 0771234567).');
            return;
        }
        if (!packageDate) {
            setSubmitError('Please select the package need date.');
            return;
        }

        setSubmitting(true);
        setSubmitError('');

        try {
            const res = await fetch(API_ENDPOINTS.BOOKINGS, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    vehicleType: vehicle.vehicleType,
                    vehicleName: vehicle.name,
                    tripType: 'Seasonal Package',
                    pickupLocation: 'Colombo',
                    dropoffLocation: 'Sri Pada (Hatton Route)',
                    destinations: [],
                    dateTime: new Date(`${packageDate}T00:00:00`).toISOString(),
                    numberOfDays: 2,
                    maxPersons: vehicle.maxPersons,
                    maxBags: vehicle.maxBags,
                    name: trimmedName,
                    telephone: cleanedPhone,
                    additionalPhones: [],
                    email: 'seasonal-package@senutours.lk',
                    remark: `Sri Padaya (Adam's Peak) Special Seasonal Package | Colombo → Sri Padaya (Hatton Route) | ${vehicle.kmCount} / ${vehicle.hourCount} | Price: ${vehicle.price}`,
                    matchedPackage: {
                        packageName: "Sri Padaya (Adam's Peak) Special Seasonal Package",
                        km: 300,
                        hrs: 43,
                        rateAmount: vehicle.numericPrice,
                        route: 'Colombo → Sri Padaya (Hatton Route)',
                    },
                    additionalHours: 0,
                    routeDistance: 300000,
                    routeDuration: 43,
                    totalPrice: vehicle.numericPrice,
                }),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                setSubmitError(errData.message || 'Failed to send request. Please try again.');
                return;
            }

            setSubmitSuccess(true);
            setCustomerName('');
            setPhoneNumber('');
            setPackageDate('');
        } catch (err) {
            console.error("Error submitting Adam's Peak vehicle request:", err);
            setSubmitError('Network error. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-screen bg-[#041d1a] flex flex-col justify-between">
            {/* Full-Page Background Video (exact match with /packages/adams-peak) */}
            <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none bg-[#041d1a]">
                <div ref={videoLayerRef} className="absolute -inset-10 will-change-transform">
                    <video
                        ref={videoRef}
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        poster="/videos/adams-peak-poster.jpg"
                        onTimeUpdate={handleVideoTimeUpdate}
                        aria-hidden="true"
                        className="w-full h-full object-cover opacity-60"
                    >
                        <source src="/videos/adams-peak-3d.mp4" type="video/mp4" />
                    </video>
                </div>
                <div className="absolute inset-0 bg-gradient-to-b from-[#041d1a]/65 via-[#062c28]/50 to-[#020f17]/82" />
            </div>

            {/* Two-Column Content Area: Left Animated Showcase + Right Vehicle Package Card */}
            <div className="relative z-10 flex-1 w-full px-4 sm:px-6 lg:pl-10 xl:pl-16 lg:pr-6 pt-24 pb-8 sm:pt-28 sm:pb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                {/* Left Space: Animated "ADAM'S PEAK" Title & Vehicle Package Brief */}
                <div className="w-full lg:w-[44%] xl:w-[46%] flex flex-col justify-center text-left lg:pr-4">
                    <style>{`
                        @keyframes adamsLetterReveal {
                            0% {
                                opacity: 0;
                                transform: translateY(28px) scale(0.92);
                                filter: blur(6px);
                            }
                            100% {
                                opacity: 1;
                                transform: translateY(0) scale(1);
                                filter: blur(0);
                            }
                        }
                        @keyframes adamsLetterFloat {
                            0%, 100% {
                                transform: translateY(0);
                            }
                            50% {
                                transform: translateY(-4px);
                            }
                        }
                        @keyframes adamsFadeUp {
                            0% {
                                opacity: 0;
                                transform: translateY(18px);
                            }
                            100% {
                                opacity: 1;
                                transform: translateY(0);
                            }
                        }
                    `}</style>

                    <div
                        className="flex flex-wrap items-center gap-2.5 mb-4"
                        style={{ animation: 'adamsFadeUp 0.65s ease-out both' }}
                    >
                        <Link
                            href="/packages/adams-peak"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md text-emerald-100 text-xs font-semibold transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Back to Packages
                        </Link>
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/45 backdrop-blur-md text-amber-200 text-xs sm:text-sm font-bold tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.18)]">
                            <Mountain className="w-4 h-4 text-amber-300" />
                            Sri Pada Season Special • 2,243m
                        </div>
                    </div>

                    <h1
                        aria-label={`Sri Padaya (Adam's Peak) ${vehicle.name} Package`}
                        className="text-5xl sm:text-7xl xl:text-[5rem] 2xl:text-[5.5rem] font-black tracking-tight leading-[1.05] text-white drop-shadow-[0_8px_32px_rgba(0,0,0,0.85)] flex flex-wrap items-center"
                    >
                        {"SRI PADAYA".split('').map((char, idx) => (
                            <span
                                key={idx}
                                className="inline-block"
                                style={{
                                    animation: `adamsLetterReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.06}s both, adamsLetterFloat 4s ease-in-out ${1.2 + idx * 0.12}s infinite`,
                                    whiteSpace: char === ' ' ? 'pre' : 'normal',
                                    color: idx >= 4 ? '#fcd34d' : '#ffffff',
                                    textShadow: idx >= 4
                                        ? '0 4px 28px rgba(251, 191, 36, 0.45)'
                                        : '0 6px 28px rgba(0, 0, 0, 0.75)',
                                }}
                            >
                                {char === ' ' ? '\u00A0' : char}
                            </span>
                        ))}
                    </h1>

                    <p
                        className="mt-2 text-xl sm:text-2xl xl:text-[1.75rem] font-bold text-emerald-100 tracking-wide drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]"
                        style={{ animation: 'adamsFadeUp 0.75s ease-out 0.45s both' }}
                    >
                        (Adam&apos;s Peak) — {vehicle.name} Package
                    </p>

                    <div
                        className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-transparent"
                        style={{ animation: 'adamsFadeUp 0.75s ease-out 0.55s both' }}
                    />

                    <div
                        className="mt-5 max-w-2xl rounded-3xl bg-gradient-to-br from-[#041d1a]/75 via-[#062c28]/65 to-[#020f17]/75 backdrop-blur-md border border-white/20 border-l-4 border-l-amber-300/80 p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)] space-y-4"
                        style={{ animation: 'adamsFadeUp 0.8s ease-out 0.7s both' }}
                    >
                        <p className="text-base sm:text-lg text-emerald-50/95 leading-relaxed font-normal">
                            Travel comfortably to <strong className="text-amber-200 font-semibold">Sri Padaya (Adam&apos;s Peak)</strong> in our <strong className="text-white font-semibold">{vehicle.name}</strong> ({vehicle.acType}). {vehicle.idealFor}.
                        </p>
                        <p className="text-base sm:text-lg text-emerald-100/90 leading-relaxed">
                            The annual pilgrimage season starts in <strong className="text-amber-300 font-bold">December</strong> (Unduvap Poya) and ends in <strong className="text-amber-300 font-bold">May</strong> (Vesak Poya). Enjoy transparent seasonal pricing with experienced hill-country drivers and full fuel included.
                        </p>

                        {/* Season & Route Info Pills */}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-emerald-50 text-xs sm:text-sm font-bold shadow-sm">
                                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                                Season: <span className="text-amber-200">December – May</span>
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                                Colombo → Sri Pada (Hatton Route)
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                                <Gauge className="w-3.5 h-3.5 text-amber-300" />
                                {vehicle.kmCount} Included
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                                <Clock className="w-3.5 h-3.5 text-amber-300" />
                                {vehicle.hourCount} Duration
                            </div>
                        </div>

                        {/* Package Highlights (same 3 white cards) */}
                        <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm leading-tight">With Driver &amp; Fuel Included</h3>
                                    <p className="text-xs text-slate-600 mt-1 leading-snug">
                                        Courteous, hill-country experienced driver and full fuel for 300km.
                                    </p>
                                </div>
                            </div>
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm leading-tight">Flexible Nallathanniya &amp; Hatton Trips</h3>
                                    <p className="text-xs text-slate-600 mt-1 leading-snug">
                                        Colombo pickup with 43hrs waiting time for your climb and return.
                                    </p>
                                </div>
                            </div>
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm leading-tight">24/7 Support &amp; Hotline</h3>
                                    <p className="text-xs text-slate-600 mt-1 leading-snug">
                                        Round-the-clock assistance — call <strong>0112 787 787 / 0702 787 787</strong>.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right-Side Content Card Container (exact match with /packages/adams-peak) */}
                <div className="w-full lg:w-[54%] xl:w-[50%] max-w-[740px] rounded-2xl bg-[#041d1a]/75 backdrop-blur-md border border-white/15 shadow-2xl p-4 sm:p-5 space-y-4">
                    <main className="w-full space-y-4">
                        <div className="text-center">
                            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider mb-1">
                                <Car className="w-3 h-3" />
                                {vehicle.vehicleType} Package Details
                            </div>
                            <h2 className="text-lg sm:text-xl font-extrabold text-white drop-shadow-md">
                                {vehicle.name} — Sri Padaya (Adam&apos;s Peak) Rate
                            </h2>
                            <p className="text-xs sm:text-sm text-emerald-100/90 mt-0.5 drop-shadow">
                                Review package details and submit your booking request below.
                            </p>
                        </div>

                        {/* Inner Split: Vehicle Showcase Card + Booking Form */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
                            {/* Vehicle Card (matching /packages/adams-peak card style) */}
                            <div className="rounded-xl bg-white/95 backdrop-blur-md border border-white/60 shadow-lg overflow-hidden flex flex-col justify-between">
                                <div>
                                    <div
                                        className="px-3 py-2 text-white flex items-center justify-between gap-2"
                                        style={{
                                            background: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
                                        }}
                                    >
                                        <div className="min-w-0">
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-amber-300 block leading-none">
                                                {vehicle.vehicleType} Package
                                            </span>
                                            <h3 className="text-base font-extrabold leading-tight mt-0.5 truncate">
                                                {vehicle.name}
                                            </h3>
                                        </div>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-amber-200 flex-shrink-0">
                                            <Users className="w-3 h-3 text-amber-300" />
                                            {vehicle.maxPersons} Pax
                                        </span>
                                    </div>

                                    <div className="relative w-full aspect-[16/9] overflow-hidden bg-slate-100">
                                        <img
                                            src={vehicle.image}
                                            alt={vehicle.name}
                                            className="w-full h-full object-cover object-center"
                                        />
                                        <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/15 to-transparent pointer-events-none" />
                                    </div>

                                    <div className="p-3 space-y-2.5">
                                        <div className="flex items-baseline justify-between gap-1 border-b border-slate-100 pb-2">
                                            <span className="text-xs font-semibold text-slate-500">
                                                Driver &amp; Fuel Included
                                            </span>
                                            <span className="text-xl font-extrabold text-emerald-700 whitespace-nowrap">
                                                {vehicle.price}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-1.5 text-center">
                                            <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5">
                                                <Users className="w-3.5 h-3.5 text-emerald-700 mx-auto mb-0.5" />
                                                <div className="text-[8px] font-bold uppercase text-slate-500">Seats</div>
                                                <div className="text-[11px] font-extrabold text-slate-800">{vehicle.maxPersons} Pax</div>
                                            </div>
                                            <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5">
                                                <Briefcase className="w-3.5 h-3.5 text-emerald-700 mx-auto mb-0.5" />
                                                <div className="text-[8px] font-bold uppercase text-slate-500">Bags</div>
                                                <div className="text-[11px] font-extrabold text-slate-800">{vehicle.maxBags} Bags</div>
                                            </div>
                                            <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-1.5">
                                                <Snowflake className="w-3.5 h-3.5 text-emerald-700 mx-auto mb-0.5" />
                                                <div className="text-[8px] font-bold uppercase text-slate-500">Comfort</div>
                                                <div className="text-[10px] font-extrabold text-slate-800 truncate">{vehicle.acType.split(' ')[0]}</div>
                                            </div>
                                        </div>

                                        <ul className="space-y-1.5 pt-1">
                                            {vehicle.highlights.slice(0, 3).map((item, idx) => (
                                                <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-700 leading-snug">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Booking Request Form Card */}
                            <div
                                className="rounded-xl border border-amber-300/35 shadow-lg p-4 text-white flex flex-col justify-between"
                                style={{
                                    background: 'linear-gradient(155deg, #064e3b 0%, #0f172a 100%)',
                                }}
                            >
                                <div className="space-y-3">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                                            Instant Booking Request
                                        </span>
                                        <h3 className="text-base font-extrabold mt-0.5">
                                            Reserve {vehicle.name}
                                        </h3>
                                    </div>

                                    {submitSuccess ? (
                                        <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 p-4 text-center space-y-2.5 my-4">
                                            <CheckCircle2 className="w-9 h-9 text-emerald-300 mx-auto" />
                                            <div className="text-sm font-extrabold text-white">
                                                Booking Request Sent!
                                            </div>
                                            <p className="text-xs text-emerald-100">
                                                Our team received your Sri Padaya (Adam&apos;s Peak) request for <strong>{vehicle.name}</strong> and will contact you shortly.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setSubmitSuccess(false)}
                                                className="mt-1 px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                                            >
                                                Send Another Request
                                            </button>
                                        </div>
                                    ) : (
                                        <form onSubmit={handleSendRequest} className="space-y-3">
                                            <div>
                                                <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                                                    Customer Name
                                                </label>
                                                <div className="relative">
                                                    <User className="w-3.5 h-3.5 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="text"
                                                        required
                                                        value={customerName}
                                                        onChange={(e) => setCustomerName(e.target.value)}
                                                        placeholder="Enter your full name"
                                                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs focus:outline-none focus:border-amber-300"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                                                    Phone Number
                                                </label>
                                                <div className="relative">
                                                    <Phone className="w-3.5 h-3.5 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="tel"
                                                        required
                                                        value={phoneNumber}
                                                        onChange={(e) => setPhoneNumber(e.target.value)}
                                                        placeholder="07X XXX XXXX"
                                                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs focus:outline-none focus:border-amber-300"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1">
                                                    Package Need Date
                                                </label>
                                                <div className="relative">
                                                    <Calendar className="w-3.5 h-3.5 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="date"
                                                        required
                                                        min={todayStr}
                                                        value={packageDate}
                                                        onChange={(e) => setPackageDate(e.target.value)}
                                                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-xs focus:outline-none focus:border-amber-300 [color-scheme:dark]"
                                                    />
                                                </div>
                                            </div>

                                            {submitError && (
                                                <div className="rounded-lg bg-red-500/20 border border-red-400/50 px-2.5 py-1.5 text-[11px] text-red-200 font-medium">
                                                    {submitError}
                                                </div>
                                            )}

                                            <button
                                                type="submit"
                                                disabled={submitting}
                                                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs shadow-lg cursor-pointer transition-all"
                                            >
                                                {submitting ? (
                                                    <>
                                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                        Sending Request...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Send className="w-3.5 h-3.5" />
                                                        Send Request
                                                    </>
                                                )}
                                            </button>
                                        </form>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Other Vehicles Selector (navigate to each vehicle's dedicated page) */}
                        <div className="space-y-2 pt-1">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                                    Switch Vehicle Package
                                </span>
                                <span className="text-[10px] text-emerald-100/75">
                                    Click any vehicle to view its page
                                </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {ADAMS_PEAK_PACKAGES.filter((p) => p.slug !== vehicle.slug).map((item) => (
                                    <Link
                                        key={item.slug}
                                        href={`/packages/adams-peak/${item.slug}`}
                                        className="group rounded-lg bg-white/94 hover:bg-white border border-white/50 hover:border-amber-300 shadow-sm hover:shadow-md overflow-hidden transition-all flex flex-col"
                                    >
                                        <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden">
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                loading="lazy"
                                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                        <div className="px-2 py-1.5">
                                            <div className="text-[10px] font-extrabold text-slate-900 truncate" title={item.name}>
                                                {item.name}
                                            </div>
                                            <div className="text-[10px] font-bold text-emerald-700 leading-tight mt-0.5">
                                                {item.price}
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {/* Terms & Hotline Box (exact match with /packages/adams-peak) */}
                        <div className="rounded-xl bg-white/92 backdrop-blur-md border border-emerald-200/80 p-3 sm:p-3.5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                            <div>
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                                    Need a custom pickup or group bus?
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                                    Call our 24/7 booking desk for custom pickup cities, multi-vehicle groups, or T&amp;C inquiries.
                                </p>
                            </div>
                            <a
                                href="tel:0702787787"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md whitespace-nowrap transition-colors"
                            >
                                <Phone className="w-3.5 h-3.5" />
                                0702 787 787
                            </a>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}

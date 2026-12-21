'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { API_ENDPOINTS } from '@/config/api';
import {
    Mountain,
    MapPin,
    Users,
    Gauge,
    Clock,
    CheckCircle2,
    Phone,
    User,
    Calendar,
    Send,
    Loader2,
    X,
    ArrowLeft,
    Sparkles,
    Car,
} from 'lucide-react';

interface AdamsPeakVehicle {
    name: string;
    vehicleType: 'Car' | 'Van';
    price: string;
    numericPrice: number;
    passengers: string;
    maxPersons: number;
    maxBags: number;
    kmCount: string;
    hourCount: string;
}

const ADAMS_PEAK_PACKAGES: AdamsPeakVehicle[] = [
    { name: 'Alto Car', vehicleType: 'Car', price: 'Rs. 23,000/=', numericPrice: 23000, passengers: '3 Passengers', maxPersons: 3, maxBags: 2, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Wagon R Car', vehicleType: 'Car', price: 'Rs. 24,600/=', numericPrice: 24600, passengers: '3 Passengers', maxPersons: 3, maxBags: 2, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Aqua Car', vehicleType: 'Car', price: 'Rs. 27,700/=', numericPrice: 27700, passengers: '4 Passengers', maxPersons: 4, maxBags: 2, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Mini Van', vehicleType: 'Van', price: 'Rs. 28,300/=', numericPrice: 28300, passengers: '6 Passengers', maxPersons: 6, maxBags: 3, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Axio Car', vehicleType: 'Car', price: 'Rs. 31,000/=', numericPrice: 31000, passengers: '4 Passengers', maxPersons: 4, maxBags: 2, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Non AC 14 Seater Van', vehicleType: 'Van', price: 'Rs. 32,000/=', numericPrice: 32000, passengers: '14 Passengers', maxPersons: 14, maxBags: 4, kmCount: '300km', hourCount: '43hrs' },
    { name: 'Dual AC 09 Seater Van', vehicleType: 'Van', price: 'Rs. 34,800/=', numericPrice: 34800, passengers: '9 Passengers', maxPersons: 9, maxBags: 4, kmCount: '300km', hourCount: '43hrs' },
    { name: 'KDH Flatroof Van', vehicleType: 'Van', price: 'Rs. 39,300/=', numericPrice: 39300, passengers: '9 Passengers', maxPersons: 9, maxBags: 4, kmCount: '300km', hourCount: '43hrs' },
    { name: 'KDH Highroof Van', vehicleType: 'Van', price: 'Rs. 45,600/=', numericPrice: 45600, passengers: '14 Passengers', maxPersons: 14, maxBags: 5, kmCount: '300km', hourCount: '43hrs' },
];

const PHONE_REGEX = /^(?:\+94|0)?[0-9]{9,10}$/;

export default function AdamsPeakPackageDetailsPage() {
    const [selectedVehicle, setSelectedVehicle] = useState<AdamsPeakVehicle | null>(null);
    const [customerName, setCustomerName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [packageDate, setPackageDate] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    // 3D perspective camera rig for the background video (smooth mouse tilt + scroll parallax)
    const videoLayerRef = useRef<HTMLDivElement | null>(null);
    const mistLayerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let targetX = 0;
        let targetY = 0;
        let currentX = 0;
        let currentY = 0;
        let scrollY = window.scrollY || 0;
        let rafId = 0;

        const handleMouseMove = (e: MouseEvent) => {
            targetX = (e.clientX / window.innerWidth - 0.5) * 2;  // -1 to 1
            targetY = (e.clientY / window.innerHeight - 0.5) * 2; // -1 to 1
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
            if (mistLayerRef.current) {
                mistLayerRef.current.style.transform = `perspective(1200px) rotateX(${(rotateX * 0.5).toFixed(2)}deg) rotateY(${(rotateY * 0.5).toFixed(2)}deg) translate3d(${(translateX * 1.6).toFixed(1)}px, ${(translateY * 1.4).toFixed(1)}px, 40px) scale(1.15)`;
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

    // Loop only the clean 0s - 22.8s aerial footage (skipping the ending text overlay at 25s)
    const handleVideoTimeUpdate = () => {
        const video = videoRef.current;
        if (video && video.currentTime >= 22.8) {
            video.currentTime = 0;
            video.play().catch(() => { });
        }
    };

    const closeModal = () => {
        setSelectedVehicle(null);
        setCustomerName('');
        setPhoneNumber('');
        setPackageDate('');
        setSubmitError('');
        setSubmitSuccess(false);
        setSubmitting(false);
    };

    useEffect(() => {
        if (!selectedVehicle) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') closeModal();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedVehicle]);

    const handleSendRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedVehicle) return;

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
                    vehicleType: selectedVehicle.vehicleType,
                    vehicleName: selectedVehicle.name,
                    tripType: 'Seasonal Package',
                    pickupLocation: 'Colombo',
                    dropoffLocation: 'Sri Pada (Hatton Route)',
                    destinations: [],
                    dateTime: new Date(`${packageDate}T00:00:00`).toISOString(),
                    numberOfDays: 2,
                    maxPersons: selectedVehicle.maxPersons,
                    maxBags: selectedVehicle.maxBags,
                    name: trimmedName,
                    telephone: cleanedPhone,
                    additionalPhones: [],
                    email: 'seasonal-package@senutours.lk',
                    remark: `Adam's Peak Special Seasonal Package | Colombo → Sri Pada (Hatton Route) | ${selectedVehicle.kmCount} / ${selectedVehicle.hourCount} | Price: ${selectedVehicle.price}`,
                    matchedPackage: {
                        packageName: "Adam's Peak Special Seasonal Package",
                        km: 300,
                        hrs: 43,
                        rateAmount: selectedVehicle.numericPrice,
                        route: 'Colombo → Sri Pada (Hatton Route)',
                    },
                    additionalHours: 0,
                    routeDistance: 300000,
                    routeDuration: 43,
                    totalPrice: selectedVehicle.numericPrice,
                }),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                setSubmitError(errData.message || 'Failed to send request. Please try again.');
                return;
            }

            setSubmitSuccess(true);
        } catch (err) {
            console.error('Error submitting Adam\'s Peak request:', err);
            setSubmitError('Network error. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-screen bg-[#062c28] flex flex-col justify-between">
            {/* Full-Page Background Video */}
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
                {/* Subtle cinematic depth vignette for crisp text readability */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#041d1a]/65 via-[#062c28]/50 to-[#020f17]/82" />
            </div>

            {/* Two-Column Content Area: Left Animated Showcase + Right Package Card */}
            <div className="relative z-10 flex-1 w-full px-4 sm:px-6 lg:pl-10 xl:pl-16 lg:pr-6 pt-24 pb-8 sm:pt-28 sm:pb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                {/* Left Space: Animated "ADAM'S PEAK" Title & Brief */}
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
                            href="/#seasonal-packages"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md text-emerald-100 text-xs font-semibold transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Back to Home
                        </Link>
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/45 backdrop-blur-md text-amber-200 text-xs sm:text-sm font-bold tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.18)]">
                            <Mountain className="w-4 h-4 text-amber-300" />
                            Sri Pada Season Special • 2,243m
                        </div>
                    </div>

                    <h1
                        aria-label="Adam's Peak Special Packages"
                        className="text-5xl sm:text-6xl xl:text-7xl 2xl:text-[5rem] font-black tracking-tight leading-[1.05] text-white drop-shadow-[0_8px_32px_rgba(0,0,0,0.85)] flex flex-wrap items-center"
                    >
                        {"ADAM'S PEAK".split('').map((char, idx) => (
                            <span
                                key={idx}
                                className="inline-block"
                                style={{
                                    animation: `adamsLetterReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.06}s both, adamsLetterFloat 4s ease-in-out ${1.2 + idx * 0.12}s infinite`,
                                    whiteSpace: char === ' ' ? 'pre' : 'normal',
                                    color: idx >= 7 ? '#fcd34d' : '#ffffff',
                                    textShadow: idx >= 7
                                        ? '0 4px 28px rgba(251, 191, 36, 0.45)'
                                        : '0 6px 28px rgba(0, 0, 0, 0.75)',
                                }}
                            >
                                {char === ' ' ? '\u00A0' : char}
                            </span>
                        ))}
                    </h1>

                    <p
                        className="mt-2 text-lg sm:text-xl xl:text-2xl font-bold text-emerald-100 tracking-wide drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]"
                        style={{ animation: 'adamsFadeUp 0.75s ease-out 0.45s both' }}
                    >
                        Special Seasonal Packages
                    </p>

                    <div
                        className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-transparent"
                        style={{ animation: 'adamsFadeUp 0.75s ease-out 0.55s both' }}
                    />

                    <div
                        className="mt-5 max-w-2xl rounded-3xl bg-gradient-to-br from-[#041d1a]/75 via-[#062c28]/65 to-[#020f17]/75 backdrop-blur-md border border-white/20 border-l-4 border-l-amber-300/80 p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)] space-y-4"
                        style={{ animation: 'adamsFadeUp 0.8s ease-out 0.7s both' }}
                    >
                        <p className="text-sm sm:text-base text-emerald-50/95 leading-relaxed font-normal">
                            Rising <strong className="text-white font-semibold">2,243 meters</strong> in Sri Lanka&apos;s central highlands, <strong className="text-amber-200 font-semibold">Adam&apos;s Peak (Sri Pada)</strong> is a revered sacred mountain celebrated for its illuminated night-climb trail, spiritual summit footprint, and unforgettable sunrise above a sea of clouds. Plan your pilgrimage with comfortable private A/C vehicles, experienced drivers, and transparent seasonal package rates.
                        </p>
                        <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
                            The annual pilgrimage season starts in <strong className="text-amber-300 font-bold">December</strong> (Unduvap Poya) and ends in <strong className="text-amber-300 font-bold">May</strong> (Vesak Poya), welcoming devotees and travelers from across the world.
                        </p>

                        {/* Season & Route Info Pills */}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-emerald-50 text-xs font-bold shadow-sm">
                                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                                Season: <span className="text-amber-200">December – May</span>
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold">
                                <MapPin className="w-3.5 h-3.5 text-amber-300" />
                                Colombo → Sri Pada (Hatton Route)
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold">
                                <Gauge className="w-3.5 h-3.5 text-amber-300" />
                                300km Included
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold">
                                <Clock className="w-3.5 h-3.5 text-amber-300" />
                                43hrs Duration
                            </div>
                        </div>

                        {/* Package Highlights */}
                        <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-xs leading-tight">With Driver &amp; Fuel Included</h3>
                                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                                        Courteous, hill-country experienced driver and full fuel for 300km.
                                    </p>
                                </div>
                            </div>
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-xs leading-tight">Flexible Nallathanniya &amp; Hatton Trips</h3>
                                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                                        Colombo pickup with 43hrs waiting time for your climb and return.
                                    </p>
                                </div>
                            </div>
                            <div className="rounded-xl bg-white/92 backdrop-blur-md border border-white/50 p-3 shadow-md flex items-start gap-2 transition-transform duration-300 hover:-translate-y-0.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-bold text-slate-900 text-xs leading-tight">24/7 Support &amp; Hotline</h3>
                                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                                        Round-the-clock assistance — call <strong>0112 787 787 / 0702 787 787</strong>.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right-Side Content Card Container */}
                <div className="w-full lg:w-[54%] xl:w-[50%] max-w-[740px] rounded-2xl bg-[#041d1a]/75 backdrop-blur-md border border-white/15 shadow-2xl p-4 sm:p-5 space-y-4">
                    {/* Main Content */}
                    <main className="w-full space-y-4">
                        {/* Vehicle Packages Grid */}
                        <div>
                            <div className="text-center mb-3">
                                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-200 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider mb-1">
                                    <Car className="w-3 h-3" />
                                    Choose Your Vehicle
                                </div>
                                <h2 className="text-base sm:text-lg font-extrabold text-white drop-shadow-md">
                                    Available Vehicles &amp; Seasonal Rates
                                </h2>
                                <p className="text-[11px] text-emerald-100/90 mt-0.5 drop-shadow">
                                    Select any vehicle below to send your Adam&apos;s Peak booking request.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {ADAMS_PEAK_PACKAGES.map((pkg) => (
                                    <div
                                        key={pkg.name}
                                        className="rounded-xl bg-white/94 backdrop-blur-md border border-white/60 shadow-lg hover:shadow-xl hover:border-emerald-300 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden flex flex-col justify-between"
                                    >
                                        <div>
                                            <div
                                                className="px-2.5 py-1.5 text-white flex items-center justify-between gap-1.5"
                                                style={{
                                                    background: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
                                                }}
                                            >
                                                <div className="min-w-0">
                                                    <span className="text-[8px] font-bold uppercase tracking-widest text-amber-300 block leading-none">
                                                        {pkg.vehicleType} Package
                                                    </span>
                                                    <h3 className="text-xs font-extrabold leading-tight mt-0.5 truncate" title={pkg.name}>
                                                        {pkg.name}
                                                    </h3>
                                                </div>
                                                <Sparkles className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                                            </div>

                                            <div className="p-2.5 space-y-2">
                                                <div className="flex items-baseline justify-between gap-1 border-b border-slate-100 pb-1.5">
                                                    <span className="text-[10px] font-semibold text-slate-500 leading-tight">
                                                        Driver &amp; Fuel
                                                    </span>
                                                    <span className="text-sm sm:text-base font-extrabold text-emerald-700 whitespace-nowrap">
                                                        {pkg.price}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-3 gap-1 text-center">
                                                    <div className="rounded-md bg-slate-50 border border-slate-200/70 p-1">
                                                        <Users className="w-3 h-3 text-emerald-700 mx-auto mb-0.5" />
                                                        <div className="text-[8px] font-bold uppercase text-slate-500 leading-none">Seats</div>
                                                        <div className="text-[10px] font-extrabold text-slate-800 mt-0.5">{pkg.maxPersons} Pax</div>
                                                    </div>
                                                    <div className="rounded-md bg-slate-50 border border-slate-200/70 p-1">
                                                        <Gauge className="w-3 h-3 text-emerald-700 mx-auto mb-0.5" />
                                                        <div className="text-[8px] font-bold uppercase text-slate-500 leading-none">Distance</div>
                                                        <div className="text-[10px] font-extrabold text-slate-800 mt-0.5">{pkg.kmCount}</div>
                                                    </div>
                                                    <div className="rounded-md bg-slate-50 border border-slate-200/70 p-1">
                                                        <Clock className="w-3 h-3 text-emerald-700 mx-auto mb-0.5" />
                                                        <div className="text-[8px] font-bold uppercase text-slate-500 leading-none">Duration</div>
                                                        <div className="text-[10px] font-extrabold text-slate-800 mt-0.5">{pkg.hourCount}</div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="px-2.5 pb-2.5">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedVehicle(pkg)}
                                                className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] shadow transition-all active:scale-95 cursor-pointer"
                                            >
                                                <Send className="w-3 h-3" />
                                                Send Request
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Terms & Hotline Box */}
                        <div className="rounded-xl bg-white/92 backdrop-blur-md border border-emerald-200/80 p-3 sm:p-3.5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                            <div>
                                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                                    Need a custom pickup or group bus?
                                </h3>
                                <p className="text-[11px] text-slate-600 mt-0.5">
                                    Call our 24/7 booking desk for custom pickup cities, multi-vehicle groups, or T&amp;C inquiries.
                                </p>
                            </div>
                            <a
                                href="tel:0702787787"
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md whitespace-nowrap transition-colors"
                            >
                                <Phone className="w-3.5 h-3.5" />
                                0702 787 787
                            </a>
                        </div>
                    </main>
                </div>
            </div>

            {/* Booking Request Modal */}
            {selectedVehicle && (
                <div
                    onClick={closeModal}
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative my-auto w-full max-w-[430px] max-h-[90dvh] overflow-y-auto flex flex-col rounded-2xl shadow-2xl border border-amber-300/45"
                        style={{
                            background: 'linear-gradient(160deg, rgba(6, 78, 59, 0.97) 0%, rgba(15, 23, 42, 0.98) 100%)',
                        }}
                    >
                        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400" />
                        <div className="p-5 space-y-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                        Sri Pada Season Special
                                    </div>
                                    <h3 className="text-xl font-extrabold text-white">{selectedVehicle.name}</h3>
                                    <p className="text-xs text-emerald-100/80 mt-0.5">
                                        Colombo → Sri Pada (Hatton Route) &middot; {selectedVehicle.kmCount} &middot; {selectedVehicle.hourCount}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    aria-label="Close modal"
                                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="rounded-xl bg-amber-400/15 border border-amber-300/40 px-4 py-2.5 flex items-center justify-between">
                                <span className="text-xs font-bold text-amber-200 uppercase">Package Price</span>
                                <span className="text-2xl font-extrabold text-amber-300">{selectedVehicle.price}</span>
                            </div>

                            {submitSuccess ? (
                                <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 p-4 text-center space-y-2.5">
                                    <CheckCircle2 className="w-8 h-8 text-emerald-300 mx-auto" />
                                    <div className="text-base font-extrabold text-white">Request Sent Successfully!</div>
                                    <p className="text-xs text-emerald-100/90">
                                        Your Adam&apos;s Peak request for <strong>{selectedVehicle.name}</strong> has been sent. Our team will contact you shortly.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-extrabold text-sm cursor-pointer"
                                    >
                                        Done
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSendRequest} className="space-y-3">
                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 mb-1">
                                            Customer Name
                                        </label>
                                        <div className="relative">
                                            <User className="w-4 h-4 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                required
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                placeholder="Enter your full name"
                                                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 text-sm focus:outline-none focus:border-amber-300"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 mb-1">
                                                Phone Number
                                            </label>
                                            <div className="relative">
                                                <Phone className="w-4 h-4 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type="tel"
                                                    inputMode="tel"
                                                    required
                                                    value={phoneNumber}
                                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                                    placeholder="07X XXX XXXX"
                                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 text-sm focus:outline-none focus:border-amber-300"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-200/90 mb-1">
                                                Package Need Date
                                            </label>
                                            <div className="relative">
                                                <Calendar className="w-4 h-4 text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type="date"
                                                    required
                                                    min={todayStr}
                                                    value={packageDate}
                                                    onChange={(e) => setPackageDate(e.target.value)}
                                                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-amber-300 [color-scheme:dark]"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {submitError && (
                                        <div className="rounded-lg bg-red-500/20 border border-red-400/50 px-3 py-2 text-xs text-red-200 font-medium">
                                            {submitError}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer"
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Sending Request...
                                            </>
                                        ) : (
                                            <>
                                                <Send className="w-4 h-4" />
                                                Send Request
                                            </>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

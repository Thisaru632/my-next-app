'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Footer from '@/components/footer';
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

    const todayStr = new Date().toISOString().split('T')[0];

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
        <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex flex-col justify-between">
            {/* Hero Banner */}
            <section className="relative w-full pt-28 pb-16 sm:pt-36 sm:pb-20 overflow-hidden bg-[#062c28]">
                <Image
                    src="/offers/adams-peak-seasonal.jpg"
                    alt="Adam's Peak (Sri Pada) Special Packages"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#062c28]/80 via-[#062c28]/70 to-[#0f172a]/95" />

                <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center">
                    <div className="mb-5 flex justify-center">
                        <Link
                            href="/#seasonal-packages"
                            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-emerald-100 text-xs font-semibold transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Back to Home
                        </Link>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/45 text-amber-200 text-xs font-extrabold tracking-widest uppercase mb-4">
                        <Mountain className="w-3.5 h-3.5 text-amber-300" />
                        Sri Pada Season Special
                    </div>

                    <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                        Adam&apos;s Peak Special Packages
                    </h1>

                    <p className="mt-4 text-sm sm:text-lg text-emerald-100/90 max-w-2xl mx-auto leading-relaxed">
                        Plan your sacred Sri Pada pilgrimage &amp; sunrise journey with comfortable private A/C vehicles, experienced drivers, and transparent seasonal package rates.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                            <MapPin className="w-4 h-4 text-amber-300" />
                            Colombo → Sri Pada (Hatton Route)
                        </div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                            <Gauge className="w-4 h-4 text-amber-300" />
                            300km Included
                        </div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-bold">
                            <Clock className="w-4 h-4 text-amber-300" />
                            43hrs Duration
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
                {/* Package Highlights */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-start gap-3.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base">With Driver &amp; Fuel Included</h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Every package includes a courteous, hill-country experienced driver and full fuel for 300km.
                            </p>
                        </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-start gap-3.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base">Flexible Nallathanniya &amp; Hatton Trips</h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Convenient pickup from Colombo with comfortable waiting time (43hrs) for your climb and return.
                            </p>
                        </div>
                    </div>
                    <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex items-start gap-3.5">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base">24/7 Support &amp; Hotline</h3>
                            <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                Round-the-clock assistance throughout your pilgrimage — call <strong>0112 787 787 / 0702 787 787</strong>.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Vehicle Packages Grid */}
                <div>
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
                            <Car className="w-3.5 h-3.5" />
                            Choose Your Vehicle
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                            Available Vehicles &amp; Seasonal Rates
                        </h2>
                        <p className="text-sm text-slate-600 mt-1.5">
                            Select any vehicle below to send your Adam&apos;s Peak booking request.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {ADAMS_PEAK_PACKAGES.map((pkg) => (
                            <div
                                key={pkg.name}
                                className="rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-emerald-300 transition-all duration-200 overflow-hidden flex flex-col justify-between"
                            >
                                <div>
                                    <div
                                        className="px-5 py-4 text-white flex items-center justify-between"
                                        style={{
                                            background: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
                                        }}
                                    >
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                                                {pkg.vehicleType} Package
                                            </span>
                                            <h3 className="text-lg font-extrabold leading-tight mt-0.5">
                                                {pkg.name}
                                            </h3>
                                        </div>
                                        <Sparkles className="w-5 h-5 text-amber-300 flex-shrink-0" />
                                    </div>

                                    <div className="p-5 space-y-4">
                                        <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                                            <span className="text-xs font-semibold text-slate-500">
                                                With Driver &amp; Fuel Only
                                            </span>
                                            <span className="text-2xl font-extrabold text-emerald-700">
                                                {pkg.price}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                                                <Users className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                                                <div className="text-[10px] font-bold uppercase text-slate-500">Seats</div>
                                                <div className="text-xs font-extrabold text-slate-800 mt-0.5">{pkg.maxPersons} Pax</div>
                                            </div>
                                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                                                <Gauge className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                                                <div className="text-[10px] font-bold uppercase text-slate-500">Distance</div>
                                                <div className="text-xs font-extrabold text-slate-800 mt-0.5">{pkg.kmCount}</div>
                                            </div>
                                            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                                                <Clock className="w-4 h-4 text-emerald-700 mx-auto mb-1" />
                                                <div className="text-[10px] font-bold uppercase text-slate-500">Duration</div>
                                                <div className="text-xs font-extrabold text-slate-800 mt-0.5">{pkg.hourCount}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-5 pb-5">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedVehicle(pkg)}
                                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow transition-all active:scale-95 cursor-pointer"
                                    >
                                        <Send className="w-4 h-4" />
                                        Send Request
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Terms & Hotline Box */}
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                            Need a custom pickup or group bus?
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1">
                            Call our 24/7 booking desk for custom pickup cities, multi-vehicle groups, or T&amp;C inquiries.
                        </p>
                    </div>
                    <a
                        href="tel:0702787787"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md whitespace-nowrap transition-colors"
                    >
                        <Phone className="w-4 h-4" />
                        0702 787 787
                    </a>
                </div>
            </main>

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

            <Footer />
        </div>
    );
}

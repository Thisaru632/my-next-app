"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Mountain,
  ArrowRight,
  MapPin,
  Car,
  CheckCircle2,
  X,
  Users,
  Gauge,
  Clock,
  Phone,
  User,
  Calendar,
  Send,
  Loader2,
} from "lucide-react";
import { API_ENDPOINTS } from "@/config/api";

interface SeasonalVehicle {
  name: string;
  vehicleType: "Car" | "Van";
  price: string;
  numericPrice: number;
  passengers: string;
  maxPersons: number;
  maxBags: number;
  kmCount: string;
  hourCount: string;
}

const ADAMS_PEAK_VEHICLES: SeasonalVehicle[] = [
  { name: "Wagon R Car", vehicleType: "Car", price: "Rs. 24,600/=", numericPrice: 24600, passengers: "3 Passengers", maxPersons: 3, maxBags: 2, kmCount: "300km", hourCount: "43hrs" },
  { name: "Alto Car", vehicleType: "Car", price: "Rs. 23,000/=", numericPrice: 23000, passengers: "3 Passengers", maxPersons: 3, maxBags: 2, kmCount: "300km", hourCount: "43hrs" },
  { name: "KDH Highroof Van", vehicleType: "Van", price: "Rs. 45,600/=", numericPrice: 45600, passengers: "14 Passengers", maxPersons: 14, maxBags: 5, kmCount: "300km", hourCount: "43hrs" },
  { name: "KDH Flatroof Van", vehicleType: "Van", price: "Rs. 39,300/=", numericPrice: 39300, passengers: "9 Passengers", maxPersons: 9, maxBags: 4, kmCount: "300km", hourCount: "43hrs" },
  { name: "Dual AC 09 Seater Van", vehicleType: "Van", price: "Rs. 34,800/=", numericPrice: 34800, passengers: "9 Passengers", maxPersons: 9, maxBags: 4, kmCount: "300km", hourCount: "43hrs" },
  { name: "Non AC 14 Seater Van", vehicleType: "Van", price: "Rs. 32,000/=", numericPrice: 32000, passengers: "14 Passengers", maxPersons: 14, maxBags: 4, kmCount: "300km", hourCount: "43hrs" },
  { name: "Mini Van", vehicleType: "Van", price: "Rs. 28,300/=", numericPrice: 28300, passengers: "6 Passengers", maxPersons: 6, maxBags: 3, kmCount: "300km", hourCount: "43hrs" },
  { name: "Axio Car", vehicleType: "Car", price: "Rs. 31,000/=", numericPrice: 31000, passengers: "4 Passengers", maxPersons: 4, maxBags: 2, kmCount: "300km", hourCount: "43hrs" },
  { name: "Aqua Car", vehicleType: "Car", price: "Rs. 27,700/=", numericPrice: 27700, passengers: "4 Passengers", maxPersons: 4, maxBags: 2, kmCount: "300km", hourCount: "43hrs" },
];

const PHONE_REGEX = /^(?:\+94|0)?[0-9]{9,10}$/;

export default function SeasonalPackagesSection() {
  const [selectedVehicle, setSelectedVehicle] = useState<SeasonalVehicle | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [packageDate, setPackageDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const resetPopupState = () => {
    setSelectedVehicle(null);
    setCustomerName("");
    setPhoneNumber("");
    setPackageDate("");
    setSubmitError("");
    setSubmitSuccess(false);
    setSubmitting(false);
  };

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedVehicle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") resetPopupState();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedVehicle]);

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    const trimmedName = customerName.trim();
    const cleanedPhone = phoneNumber.replace(/[\s-]/g, "");

    if (!trimmedName) {
      setSubmitError("Please enter your name.");
      return;
    }
    if (!cleanedPhone || !PHONE_REGEX.test(cleanedPhone)) {
      setSubmitError("Please enter a valid phone number (e.g. 0771234567).");
      return;
    }
    if (!packageDate) {
      setSubmitError("Please select the package need date.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const res = await fetch(API_ENDPOINTS.BOOKINGS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleType: selectedVehicle.vehicleType,
          vehicleName: selectedVehicle.name,
          tripType: "Seasonal Package",
          pickupLocation: "Colombo",
          dropoffLocation: "Sri Pada (Hatton Route)",
          destinations: [],
          dateTime: new Date(`${packageDate}T00:00:00`).toISOString(),
          numberOfDays: 2,
          maxPersons: selectedVehicle.maxPersons,
          maxBags: selectedVehicle.maxBags,
          name: trimmedName,
          telephone: cleanedPhone,
          additionalPhones: [],
          email: "seasonal-package@senutours.lk",
          remark: `Sri Padaya (Adam's Peak) Special Seasonal Package | Colombo → Sri Padaya (Hatton Route) | ${selectedVehicle.kmCount} / ${selectedVehicle.hourCount} | Price: ${selectedVehicle.price}`,
          matchedPackage: {
            packageName: "Sri Padaya (Adam's Peak) Special Seasonal Package",
            km: 300,
            hrs: 43,
            rateAmount: selectedVehicle.numericPrice,
            route: "Colombo → Sri Padaya (Hatton Route)",
          },
          additionalHours: 0,
          routeDistance: 300000,
          routeDuration: 43,
          totalPrice: selectedVehicle.numericPrice,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setSubmitError(errData.message || "Failed to send request. Please try again.");
        return;
      }

      setSubmitSuccess(true);
    } catch (err) {
      console.error("Error submitting seasonal package request:", err);
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <section
      id="seasonal-packages"
      className="w-full py-14 sm:py-20 px-4 sm:px-6 bg-gradient-to-b from-slate-50 via-white to-slate-50"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tracking-widest uppercase mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Limited Time Offers
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Seasonal Packages
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2.5 max-w-2xl mx-auto">
            Handpicked seasonal pilgrimage and holiday travel packages across Sri Lanka with comfortable private transport.
          </p>
        </div>

        {/* Featured Seasonal Package Card */}
        <div className="rounded-3xl overflow-hidden bg-white shadow-xl border border-slate-200/80 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Image */}
          <div className="relative lg:col-span-6 min-h-[260px] sm:min-h-[340px] lg:min-h-[420px]">
            <Image
              src="/offers/adams-peak-seasonal.jpg"
              alt="Sri Padaya (Adam's Peak) Special Seasonal Packages"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-amber-300/50 text-amber-200 text-xs font-extrabold tracking-wider uppercase">
              <Mountain className="w-3.5 h-3.5 text-amber-300" />
              Sri Pada Season Special
            </div>
          </div>

          {/* Right Half: Middle Details + Right-Side Vertical Vehicle Buttons */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12">
            {/* Middle Details (matching banner details) */}
            <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between text-left bg-gradient-to-br from-white to-emerald-50/40">
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
                  Featured Seasonal Offer
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                  Sri Padaya (Adam&apos;s Peak) Special Packages
                </h3>

                {/* Route */}
                <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2">
                  <MapPin className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    Colombo → Sri Pada (Hatton Route)
                  </span>
                </div>

                <p className="text-slate-600 text-sm sm:text-base mt-4 leading-relaxed">
                  Plan your sacred Sri Pada pilgrimage &amp; sunrise journey with safe, comfortable private transport.
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-700 font-medium">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>A/C Cars, Vans &amp; Buses with experienced drivers</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Flexible Nallathanniya &amp; Hatton drop/return trips</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Special seasonal rates with 24/7 support</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6">
                <Link
                  href="/packages/adams-peak"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-base shadow-lg transition-all duration-200 active:scale-95"
                >
                  <span>Explore</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Column: Available Vehicles stacked vertically as buttons */}
            <div className="sm:col-span-5 p-4 sm:p-5 bg-slate-50/90 border-t sm:border-t-0 sm:border-l border-slate-200/80 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                <Car className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>Available Vehicles</span>
              </div>
              <p className="text-[11px] font-medium text-emerald-700 mb-3">
                Click a vehicle to check price &amp; request booking
              </p>
              <div className="flex flex-col gap-2">
                {ADAMS_PEAK_VEHICLES.map((vehicle) => (
                  <button
                    key={vehicle.name}
                    type="button"
                    onClick={() => setSelectedVehicle(vehicle)}
                    className="group flex items-center justify-between gap-2 w-full px-3 py-2 rounded-xl bg-white hover:bg-emerald-700 border border-slate-200 hover:border-emerald-700 text-slate-800 hover:text-white text-xs sm:text-sm font-bold shadow-xs transition-all duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 group-hover:bg-amber-300 flex-shrink-0 transition-colors" />
                      <span className="truncate">{vehicle.name}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white flex-shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vehicle Package Popup Banner (Adam's Peak Banner Style) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {selectedVehicle && (
              <motion.div
                key="vehicle-popup-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={resetPopupState}
                className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
              >
                <motion.div
                  key="vehicle-popup-banner"
                  initial={{ scale: 0.92, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.92, opacity: 0, y: 20 }}
                  transition={{ type: "spring", stiffness: 280, damping: 24 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative my-auto w-full max-w-[430px] max-h-[90dvh] overflow-y-auto overscroll-contain flex flex-col rounded-2xl shadow-2xl border border-amber-300/45"
                  style={{
                    background:
                      "linear-gradient(160deg, rgba(6, 78, 59, 0.97) 0%, rgba(15, 23, 42, 0.98) 100%)",
                    backdropFilter: "blur(12px)",
                  }}
                >
              {/* Top gold accent bar */}
              <div className="h-1.5 w-full flex-shrink-0 bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400" />

              {/* Adam's Peak Header Image */}
              <div className="relative w-full h-[150px] sm:h-[165px] flex-shrink-0 overflow-hidden">
                <Image
                  src="/offers/adams-peak-seasonal.jpg"
                  alt={`${selectedVehicle.name} — Sri Padaya (Adam's Peak) Package`}
                  fill
                  sizes="420px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#062c28] via-black/25 to-black/30" />

                {/* Badge */}
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-amber-300/50 text-amber-200 text-[11px] font-extrabold tracking-wider uppercase shadow">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Seasonal Package
                </div>

                {/* Close button */}
                <button
                  type="button"
                  aria-label="Close vehicle package popup"
                  onClick={resetPopupState}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-black/55 hover:bg-black/75 text-white/90 hover:text-white border border-white/20 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Title overlay */}
                <div className="absolute bottom-2.5 left-4 right-4 text-left">
                  <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold tracking-wide uppercase">
                    <Mountain className="w-3.5 h-3.5" />
                    Sri Pada Season Special
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-tight drop-shadow">
                    {selectedVehicle.name}
                  </h3>
                </div>
              </div>

              {/* Package Details */}
              <div className="p-4 sm:p-5 text-left space-y-4">
                {/* Route */}
                <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2">
                  <MapPin className="w-4 h-4 text-amber-300 flex-shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Route
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-white">
                      Colombo → Sri Pada (Hatton Route)
                    </div>
                  </div>
                </div>

                {/* Price Highlight */}
                <div className="rounded-xl bg-amber-400/15 border border-amber-300/40 px-4 py-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      Package Price
                    </div>
                    <div className="text-[11px] text-emerald-100/80">
                      With Driver &amp; Fuel Only
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-amber-300 tracking-tight">
                    {selectedVehicle.price}
                  </div>
                </div>

                {/* Passenger Count, KM Count, Hour Count */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-white/10 border border-white/15 p-3 text-center">
                    <Users className="w-4 h-4 text-amber-300 mx-auto mb-1" />
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                      Passengers
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                      {selectedVehicle.passengers}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/10 border border-white/15 p-3 text-center">
                    <Gauge className="w-4 h-4 text-amber-300 mx-auto mb-1" />
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                      KM Count
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                      {selectedVehicle.kmCount}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/10 border border-white/15 p-3 text-center">
                    <Clock className="w-4 h-4 text-amber-300 mx-auto mb-1" />
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                      Hour Count
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                      {selectedVehicle.hourCount}
                    </div>
                  </div>
                </div>

                {/* Customer Request Form */}
                {submitSuccess ? (
                  <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 p-4 text-center space-y-2.5">
                    <CheckCircle2 className="w-8 h-8 text-emerald-300 mx-auto" />
                    <div className="text-sm sm:text-base font-extrabold text-white">
                      Request Sent Successfully!
                    </div>
                    <p className="text-xs text-emerald-100/90">
                      Your Sri Padaya (Adam&apos;s Peak) package request for <strong>{selectedVehicle.name}</strong> has been received. Our team will contact you shortly.
                    </p>
                    <button
                      type="button"
                      onClick={resetPopupState}
                      className="mt-1 inline-flex items-center justify-center w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-sm shadow-lg transition-all cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSendRequest} className="space-y-2.5 pt-1">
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
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-300"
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
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/45 text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-300"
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
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-300 [color-scheme:dark]"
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
                      className="mt-1 inline-flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg transition-all duration-200 active:scale-95 cursor-pointer"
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
            </motion.div>
          </motion.div>
        )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}

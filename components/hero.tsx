"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Snackbar, Alert, Dialog } from '@mui/material';
import { TrendingFlat, Loop } from '@mui/icons-material';
import { Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import AuthModal from './AuthModal';
import RouteViewer from './RouteViewer';
import NearbyViewer from './NearbyViewer';
import { PolicyDialog } from './PolicyDialog';
import { CloseConfirmDialog } from './CloseConfirmDialog';
import { LoginRequiredDialog } from './LoginRequiredDialog';
import { CallPopupDialog } from './CallPopupDialog';
import { DropHireSuggestionDialog } from './DropHireSuggestionDialog';
import { PersonalDialog } from './PersonalDialog';
import { VehiclePhotosDialog } from './VehiclePhotosDialog';
import { DateTimePickerDialog } from './DateTimePickerDialog';
import { DayPickerDialog } from './DayPickerDialog';
import { VehicleModelDialog, TripTypeDialog, PromoDialog, ProvinceBlockDialog } from './BookingDialogs';
import { CustomCalendar } from './CustomCalendar';
import { useHeroBooking } from './useHeroBooking';
import { BookingFormCard } from './BookingFormCard';
import { TripSummaryCard } from './TripSummaryCard';

const SLIDES = [
  {
    id: "1",
    src: "/service/journey-airport.jpg",
    alt: "Airport Transfers",
    title: "Airport Transfers",
    passion: "Seamless",
    desc: "Seamless door-to-airport journeys with comfort and punctuality. Our professional drivers ensure you never miss a flight, with real-time tracking and immaculate vehicles standing by.",
  },
  {
    id: "2",
    src: "/service/journey-city.jpg",
    alt: "City Tours",
    title: "City Tours",
    passion: "Vibrant",
    desc: "Discover the vibrant heart of the city with expert local guides. From ancient temples to bustling markets, immerse yourself in the culture, history and hidden gems of Sri Lanka's finest cities.",
  },
  {
    id: "3",
    src: "/service/journey-island.jpg",
    alt: "Island Tours",
    title: "Island Tours",
    passion: "Enchanting",
    desc: "Enchanting escapes across breathtaking islands and hidden beaches. Explore pristine coastlines, turquoise lagoons, and secluded coves found only with a trusted local guide by your side.",
  },
  {
    id: "4",
    src: "/service/journey-corporate.jpg",
    alt: "Corporate Travel",
    title: "Corporate Travel",
    passion: "Professional",
    desc: "Professional, efficient, and tailored business travel solutions. From executive airport transfers to full conference logistics, we handle every detail so your team can focus on what matters.",
  },
  {
    id: "5",
    src: "/service/journey-wedding.jpg",
    alt: "Wedding & Events",
    title: "Wedding & Events",
    passion: "Magical",
    desc: "Magical moments crafted with elegance and unforgettable detail. Let us curate luxurious transportation and bespoke event travel that makes your special day truly extraordinary.",
  },
  {
    id: "6",
    src: "/service/journey-long-distance.jpg",
    alt: "Long Distance",
    title: "Long Distance",
    passion: "Exploring",
    desc: "Exploring far horizons with comfort, safety, and style. Whether crossing the island or journeying to remote highland retreats, our long-distance service keeps you relaxed every mile of the way.",
  },
];
const INTERVAL_MS = 5500;

const tripTypes = [
  { name: 'Drop', description: 'Single destination trip', icon: <TrendingFlat /> },
  { name: 'Return', description: 'Return to starting point', icon: <Loop /> },
];

export default function HeroSection() {
  const [current, setCurrent] = useState(0);
  const [prevSlide, setPrevSlide] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [firstImageLoaded, setFirstImageLoaded] = useState(false);
  const [scrollParallaxY, setScrollParallaxY] = useState(0);

  const h = useHeroBooking();
  const [ride, setRide] = useState(false);
  const [copied, setCopied] = useState(false);
  const rideMode = ride && h.requestSent;
  useEffect(() => { if (!rideMode) setCopied(false); }, [rideMode]);
  useEffect(() => {
    if (location.pathname.replace(/\/$/, '') !== '/embed/booking' || new URLSearchParams(location.search).get('view') !== 'ride') return;
    setRide(true);
    function shift(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== 'https://senucabs.com' || event.data?.type !== 'ride:scroll') return;
      const box = document.getElementById('trip-summary-section');
      if (!box || !box.parentElement || !Number.isFinite(event.data.y)) return;
      const max = box.parentElement.clientHeight - box.offsetHeight - 10;
      box.style.transform = 'translateY(' + (innerWidth >= 760 ? Math.max(0, Math.min(max, event.data.y)) : 0) + 'px)';
    }
    window.addEventListener('message', shift);
    return () => window.removeEventListener('message', shift);
  }, []);
  const rideRef = String(h.submittedBookingData?.bookingRefNo || '');


  useEffect(() => {
    setImagesLoaded(true);
    // Eagerly preload & decode all hero slides so transitions never stutter or flash
    SLIDES.forEach((slide, idx) => {
      const img = new window.Image();
      img.src = slide.src;
      if (typeof img.decode === "function") {
        img.decode()
          .then(() => {
            if (idx === 0) setFirstImageLoaded(true);
          })
          .catch(() => {
            if (idx === 0) setFirstImageLoaded(true);
          });
      } else if (idx === 0) {
        img.onload = () => setFirstImageLoaded(true);
      }
    });
    const fallbackTimer = setTimeout(() => setFirstImageLoaded(true), 300);
    return () => clearTimeout(fallbackTimer);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const y = Math.min(window.scrollY || 0, 900);
        setScrollParallaxY(y * 0.22);
        rafId = 0;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const next = useCallback(() => {
    setCurrent((prev) => {
      const n = (prev - 1 + SLIDES.length) % SLIDES.length;
      setPrevSlide(prev);
      return n;
    });
  }, []);

  useEffect(() => {
    if (paused || !imagesLoaded) return;
    const id = setInterval(next, INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, next, imagesLoaded]);

  const lastDirtyRef = useRef(false);

  // Prevent accidental navigation if form is dirty
  useEffect(() => {
    if (!h.isFormDirty) {
      lastDirtyRef.current = false;
      return;
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "You have unsaved changes in your booking. Are you sure you want to leave?";
      return e.returnValue;
    };

    const handlePopState = (e: PopStateEvent) => {
      if (h.isFormDirty) {
        h.setShowBackConfirm(true);
        // Re-push current state to stay on page
        window.history.pushState(null, "", window.location.pathname);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    // Push initial state to let us catch the NEXT back button press ONLY ONCE
    if (!lastDirtyRef.current) {
      window.history.pushState(null, "", window.location.pathname);
      lastDirtyRef.current = true;
    }

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [h.isFormDirty, h.setShowBackConfirm]);

  const goTo = (i: number) => {
    if (i === current) return;
    setPrevSlide(current);
    setCurrent(i);
  };

  return (
    <section
      className="relative w-full min-h-[100dvh] md:min-h-[125dvh] overflow-hidden transition-all duration-500 ease-in-out hero-container flex flex-col"
      style={{ background: "#071d24" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* SLIDE STACK (Zero-remount GPU-composited smooth slide + zoom + scroll parallax) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{
          transform: `translate3d(0, ${scrollParallaxY}px, 0)`,
          willChange: "transform",
        }}
      >
        {SLIDES.map((slide, i) => {
          const isActive = i === current;
          const isPrevious = i === prevSlide && prevSlide !== current;
          return (
            <div
              key={slide.src}
              className="absolute inset-0 overflow-hidden"
              style={{
                zIndex: isActive ? 2 : isPrevious ? 1 : 0,
                opacity: isActive ? 1 : isPrevious ? 1 : 0,
                transform: isActive
                  ? "translate3d(0, 0, 0) scale(1)"
                  : isPrevious
                    ? "translate3d(4%, 0, 0) scale(1.04)"
                    : "translate3d(-4%, 0, 0) scale(1.06)",
                transition: isActive
                  ? "opacity 1.1s cubic-bezier(0.22, 1, 0.36, 1), transform 1.4s cubic-bezier(0.22, 1, 0.36, 1)"
                  : "opacity 1.1s ease-out, transform 1.4s ease-out",
                willChange: "transform, opacity",
              }}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={i === 0}
                loading="eager"
                decoding="async"
                sizes="100vw"
                className="object-cover"
                style={{
                  transformOrigin: "center",
                  transform: isActive ? "scale(1.06)" : "scale(1)",
                  transition: isActive ? "transform 6.5s ease-out" : "transform 1.2s ease-out",
                  willChange: "transform",
                }}
                onLoad={() => { if (i === 0) setFirstImageLoaded(true); }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: "linear-gradient(180deg, rgba(4,29,26,0.62) 0%, rgba(6,44,40,0.52) 50%, rgba(2,15,23,0.82) 100%)",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* HERO CONTENT — Two-Column Split Matching Sri Padaya Showcase Layout */}
      <div
        className="relative flex-grow flex flex-col justify-start w-full px-4 sm:px-6 lg:pl-10 xl:pl-16 lg:pr-6 pt-28 pb-20 sm:pt-36 lg:pt-40 sm:pb-24 transition-opacity duration-500 overflow-x-hidden"
        style={{ zIndex: 10, opacity: firstImageLoaded ? 1 : 0 }}
      >
        <style>{`
          @keyframes heroLetterReveal {
            0% {
              opacity: 0;
              transform: translateY(26px) scale(0.92);
              filter: blur(6px);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
              filter: blur(0);
            }
          }
          @keyframes heroLetterFloat {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-4px); }
          }
          @keyframes heroFadeUp {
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

        <div className="w-full flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
          {/* Left Space: Animated Title & Sliding Category Cards */}
          <div className="w-full lg:w-[44%] xl:w-[46%] flex flex-col justify-start text-left lg:pr-4">
            <div
              className="flex flex-wrap items-center gap-2.5 mb-4"
              style={{ animation: "heroFadeUp 0.65s ease-out both" }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/45 backdrop-blur-md text-amber-200 text-xs sm:text-sm font-bold tracking-[0.2em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.18)]">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Sri Lanka Private Tours &amp; Cabs
              </div>
            </div>

            {(() => {
              const titleUpper = SLIDES[current].title.toUpperCase();
              const firstSpaceIdx = titleUpper.indexOf(" ");
              return (
                <h1
                  key={`hero-title-${SLIDES[current].id}`}
                  aria-label={SLIDES[current].title}
                  className="font-black tracking-tight leading-[1.08] text-white drop-shadow-[0_8px_32px_rgba(0,0,0,0.85)] flex flex-nowrap whitespace-nowrap items-center"
                  style={{ fontSize: "clamp(1.7rem, 3.2vw, 3.5rem)" }}
                >
                  {titleUpper.split("").map((char, idx) => {
                    const isGold = firstSpaceIdx !== -1 && idx > firstSpaceIdx;
                    return (
                      <span
                        key={idx}
                        className="inline-block"
                        style={{
                          animation: `heroLetterReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.04}s both, heroLetterFloat 4s ease-in-out ${1.0 + idx * 0.1}s infinite`,
                          whiteSpace: char === " " ? "pre" : "normal",
                          color: isGold ? "#fcd34d" : "#ffffff",
                          textShadow: isGold
                            ? "0 4px 28px rgba(251, 191, 36, 0.45)"
                            : "0 6px 28px rgba(0, 0, 0, 0.75)",
                        }}
                      >
                        {char === " " ? "\u00A0" : char}
                      </span>
                    );
                  })}
                </h1>
              );
            })()}

            <p
              key={`hero-desc-${SLIDES[current].id}`}
              className="mt-3 max-w-xl text-sm sm:text-base xl:text-lg text-emerald-50/90 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
              style={{ animation: "heroFadeUp 0.65s ease-out 0.15s both" }}
            >
              {SLIDES[current].desc}
            </p>

            <div
              className="mt-3 h-1 w-28 rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-transparent"
              style={{ animation: "heroFadeUp 0.75s ease-out 0.55s both" }}
            />

            {/* Active Category Label + Left-to-Right Sliding Category Cards */}
            <div className="mt-7 w-full max-w-xl" style={{ animation: "heroFadeUp 0.8s ease-out 0.65s both" }}>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-amber-300 text-[11px] font-bold tracking-[0.16em] uppercase">
                  {String(current + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")} &middot; {SLIDES[current].passion}
                </span>
                <span className="text-sm sm:text-base font-bold text-white drop-shadow">
                  {SLIDES[current].title}
                </span>
              </div>

              <div className="flex items-end gap-3 overflow-hidden py-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  {Array.from({ length: 4 }, (_, offset) => {
                    const idx = (current + offset) % SLIDES.length;
                    const slide = SLIDES[idx];
                    const isLead = offset === 0;
                    return (
                      <motion.button
                        key={slide.id}
                        type="button"
                        layout
                        onClick={() => goTo(idx)}
                        initial={{ opacity: 0, x: -48, scale: 0.92 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 48, scale: 0.92 }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className={`group relative flex-shrink-0 rounded-2xl overflow-hidden text-left cursor-pointer border transition-shadow duration-300 ${isLead
                            ? "w-[132px] sm:w-[152px] h-[182px] sm:h-[208px] border-amber-300/80 shadow-[0_14px_34px_rgba(0,0,0,0.55)]"
                            : "w-[108px] sm:w-[126px] h-[150px] sm:h-[172px] border-white/25 opacity-85 hover:opacity-100 shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
                          }`}
                      >
                        <img
                          src={slide.src}
                          alt={slide.title}
                          loading="eager"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-108"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                        <div className="absolute bottom-2.5 left-2.5 right-2.5">
                          <span className="block text-[9px] font-bold uppercase tracking-widest text-amber-300 leading-none mb-1">
                            {slide.passion}
                          </span>
                          <span className="block text-xs sm:text-sm font-extrabold text-white leading-tight drop-shadow">
                            {slide.title}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Right-Side Fare Estimate Section */}
          <div
            className="w-full lg:w-[54%] xl:w-[50%] max-w-[780px] space-y-4"
            style={{ animation: "heroFadeUp 0.9s ease-out 0.3s both" }}
          >
            <div className="flex flex-col xl:flex-row justify-center items-start gap-4 w-full">
              <BookingFormCard booking={h} />
              <div id="trip-summary-section" className="w-full xl:w-auto">
                <TripSummaryCard booking={h} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SLIDE INDICATOR DOTS */}
      <div className="absolute bottom-4 sm:bottom-8 left-0 right-0 flex items-center justify-center gap-3" style={{ zIndex: 15 }}>
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} aria-label={`Go to slide ${i + 1}`} className="transition-all duration-300 ease-in-out"
            style={{ width: i === current ? "30px" : "10px", height: "10px", borderRadius: i === current ? "5px" : "50%", background: i === current ? "#C9A961" : "rgba(255,255,255,0.4)", border: `1px solid ${i === current ? "#C9A961" : "rgba(255,255,255,0.6)"}`, padding: 0, cursor: "pointer" }} />
        ))}
      </div>

      {/* SCROLL INDICATOR */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 pb-4 hidden sm:block" style={{ zIndex: 10, animation: "fadeIn 1s ease-out 1s both" }}>
        <div className="flex flex-col items-center">
          <span className="text-white block mb-2" style={{ fontFamily: "'Montserrat', sans-serif", fontSize: "0.75rem", fontWeight: 400, letterSpacing: "0.15em", textTransform: "uppercase", opacity: 0.8 }}>Scroll</span>
          <div className="mx-auto" style={{ width: "1px", height: "50px", background: "linear-gradient(to bottom, #C9A961, transparent)", animation: "scrollLineMove 2s ease-in-out infinite" }} />
        </div>
      </div>

      {/* DIALOGS */}
      <VehicleModelDialog
        open={h.openVehicleDialog}
        onClose={() => h.setOpenVehicleDialog(false)}
        vehicleType={h.selectedCategory}
        vehicleName={h.formData.vehicleName}
        models={h.currentCategoryVehicles.models}
        onSelect={h.handleVehicleSelect}
        vehiclePricesMap={h.vehiclePricesMap}
        vehicleDiscountsMap={h.vehicleDiscountsMap}
        showPrices={h.selectedCategory !== 'SUV' && (h.formData.tripType === 'Drop'
          ? !!(h.formData.pickupLocation && h.formData.dropoffLocation)
          : !!(h.formData.pickupLocation && h.formData.destinations[0]?.address.trim())
        ) && (h.routeDistance !== null && h.routeDistance > 0)}
      />
      <TripTypeDialog open={h.openTripTypeDialog} onClose={() => h.setOpenTripTypeDialog(false)} tripType={h.formData.tripType} tripTypes={tripTypes} onSelect={h.handleTripTypeSelect} onWarn={() => { }} />
      <PromoDialog open={h.openPromoDialog} onClose={() => h.setOpenPromoDialog(false)} hasPromoOption={h.hasPromoOption} setHasPromoOption={h.setHasPromoOption} promoCodeInput={h.promoCodeInput} setPromoCodeInput={h.setPromoCodeInput} isPromoLoading={h.isPromoLoading} onSubmit={h.handlePromoSubmit} />
      <ProvinceBlockDialog open={h.showProvinceBlockDialog} onClose={() => h.setShowProvinceBlockDialog(false)} onCall={() => h.setShowCallPopup(true)} provinceName={h.blockedProvinceName} />
      <DropHireSuggestionDialog open={h.showDropHireSuggestion} onClose={() => h.setShowDropHireSuggestion(false)} onReconsider={() => { h.setShowDropHireSuggestion(false); h.setOpenTripTypeDialog(true); }} onConfirm={() => { h.setAcknowledgedDropHireSuggestion(true); h.setShowDropHireSuggestion(false); h.setOpenPersonalDialog(true); }} />
      {rideMode && <Dialog open={h.openPersonalDialog} onClose={h.handleClosePersonalDialog} aria-labelledby="ride-thanks">
        <div style={{ padding: '26px 22px', textAlign: 'center', maxWidth: 400, color: '#171717', background: 'white', fontFamily: 'Arial,sans-serif', position: 'relative' }}>
          <button style={{ position: 'absolute', right: 16, top: 8, fontSize: 23 }} aria-label="Close" onClick={h.handleClosePersonalDialog}>×</button>
          <b style={{ background: '#ffa900', borderRadius: '50%', display: 'inline-block', width: 48, lineHeight: '48px', fontSize: 28 }}>✓</b>
          <h2 id="ride-thanks" style={{ fontWeight: 800, fontSize: 27 }}>Thank You!</h2>
          <p>Your booking request has been received. Our team will contact you to confirm your ride.</p>
          {rideRef && <div style={{ background: '#ffecd0', padding: 12, margin: '16px 0', borderRadius: 12, overflowWrap: 'anywhere' }}>Booking Reference
            <strong style={{ display: 'block', fontSize: 20, userSelect: 'all' }}>{rideRef}</strong>
            <button onClick={async () => { try { await navigator.clipboard.writeText(rideRef); setCopied(true) } catch { window.prompt('Copy your reference', rideRef) } }}>{copied ? 'Copied' : 'Copy reference'}</button>
          </div>}
          <button style={{ background: '#ffa800', width: '100%', borderRadius: 10, padding: 13, color: 'black', fontWeight: 700 }} onClick={h.downloadTripSummary}>Download Trip Summary</button>
          <a href="tel:+94702787787" style={{ display: 'block', border: '1px solid', marginTop: 10, borderRadius: 10, padding: 12, fontWeight: 700 }}>Call 070 278 7787</a>
        </div>
      </Dialog>}
      <PersonalDialog open={h.openPersonalDialog && !rideMode} onClose={h.handleClosePersonalDialog} formData={h.formData} emailError={h.emailError} phoneError={h.phoneError} additionalPhoneErrors={h.additionalPhoneErrors} handleChange={h.handleChange} handleAddPhone={h.handleAddPhone} handleRemovePhone={h.handleRemovePhone} updateAdditionalPhone={h.updateAdditionalPhone} showRemark={h.showRemark} setShowRemark={h.setShowRemark} requestSent={h.requestSent} bookingRefNo={h.bookingRefNo} downloadTripSummary={h.downloadTripSummary} handleSendRequest={h.handleSendRequest} setShowCallPopup={h.setShowCallPopup} setOpenPolicyDialog={h.setOpenPolicyDialog} />
      <CallPopupDialog open={h.showCallPopup} onClose={() => h.setShowCallPopup(false)} onCopySuccess={() => { }} />
      <VehiclePhotosDialog open={h.openPhotosDialog} onClose={() => h.setOpenPhotosDialog(false)} photosVehicle={h.photosVehicle} getVehicleFolderName={h.getVehicleFolderName} />
      <DateTimePickerDialog open={h.openDateTimePicker} onClose={() => h.setOpenDateTimePicker(false)} pickerStep={h.pickerStep} setPickerStep={h.setPickerStep} tempDate={h.tempDate} setTempDate={h.setTempDate} tempHour={h.tempHour} setTempHour={h.setTempHour} tempMin={h.tempMin} setTempMin={h.setTempMin} tempAmPm={h.tempAmPm} setTempAmPm={h.setTempAmPm} minDateTime={h.minDateTime} handleChange={h.handleChange} CalendarComponent={CustomCalendar} />
      <DayPickerDialog open={h.openDayPicker} onClose={() => h.setOpenDayPicker(false)} tempDays={h.tempDays} setTempDays={h.setTempDays} handleChange={h.handleChange} routeDistance={h.routeDistance} acknowledgedDropHireSuggestion={h.acknowledgedDropHireSuggestion} setShowDropHireSuggestion={h.setShowDropHireSuggestion} />
      <PolicyDialog open={h.openPolicyDialog} onClose={() => h.setOpenPolicyDialog(false)} />
      <CloseConfirmDialog
        open={h.showCloseConfirm}
        onClose={() => h.setShowCloseConfirm(false)}
        onConfirm={h.handleConfirmClose}
        title={h.requestSent ? "Wait! Close Summary?" : "Are you sure?"}
        message={h.requestSent ? "Have you downloaded your summary? You will lose this message if you leave." : "Your entered contact information will be kept, but you will leave this step."}
      />
      <CloseConfirmDialog
        open={h.showBackConfirm}
        onClose={() => h.setShowBackConfirm(false)}
        onConfirm={h.handleConfirmBack}
        title="Leaving so soon?"
        message="You have entered booking details. Are you sure you want to go back? Your progress will be lost."
      />
      <LoginRequiredDialog open={h.showLoginAlert} onClose={() => h.setShowLoginAlert(false)} onConfirm={() => { h.setShowLoginAlert(false); h.setOpenAuthModal(true); }} />
      {h.openRouteViewer && <RouteViewer open={h.openRouteViewer} onClose={() => h.setOpenRouteViewer(false)} origin={h.formData.pickupLocation} destination={h.formData.dropoffLocation} waypoints={h.formData.destinations.map(d => d.address)} pickupCoords={h.pickupCoords} dropoffCoords={h.dropoffCoords} stopCoords={h.formData.destinations.map(d => h.stopCoords[d.id] || null)} apiKey="AIzaSyD-hNAm1fnevgihbvtPVY8O0SuzOzK_Msc" initialResponse={h.routeResponse} />}
      {h.openNearbyViewer && <NearbyViewer open={h.openNearbyViewer} onClose={() => h.setOpenNearbyViewer(false)} origin={h.formData.pickupLocation} destination={h.formData.dropoffLocation} waypoints={h.formData.destinations.map(d => d.address)} pickupCoords={h.pickupCoords} dropoffCoords={h.dropoffCoords} stopCoords={h.formData.destinations.map(d => h.stopCoords[d.id] || null)} apiKey="AIzaSyD-hNAm1fnevgihbvtPVY8O0SuzOzK_Msc" initialResponse={h.routeResponse} />}
      {h.openAuthModal && <AuthModal open={h.openAuthModal} onClose={() => h.setOpenAuthModal(false)} />}

      <Snackbar open={h.snackbarOpen} autoHideDuration={6000} onClose={h.handleSnackbarClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={h.handleSnackbarClose} severity={h.snackbarSeverity} sx={{ width: '100%' }}>{h.snackbarMessage}</Alert>
      </Snackbar>

      {/* KEYFRAMES */}
      <style>{`
        input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
        input[type=number] { -moz-appearance: textfield; }
        @keyframes kenBurns { 0% { transform: scale(1); } 100% { transform: scale(1.1); } }
        @keyframes heroCurtainReveal {
          0% { clip-path: inset(100% 0 0 0); }
          100% { clip-path: inset(0% 0 0 0); }
        }
        @keyframes heroCinematicDrift {
          0% { transform: scale(1.12) translate3d(0, 1.5%, 0); }
          100% { transform: scale(1.02) translate3d(0, -1%, 0); }
        }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scrollLineMove { 0%, 100% { opacity: 0.6; transform: scaleY(0.8); } 50% { opacity: 1; transform: scaleY(1); } }
        @keyframes loc-spin { to { transform: translateY(-50%) rotate(360deg); } }
        
        @media (min-width: 1024px) {
          .hero-container { min-height: 850px; }
        }
        @media (max-width: 1023px) {
          .hero-container { min-height: 100vh; }
        }
        @media (max-width: 640px) {
          .hero-container { padding-top: 10px; }
        }
      `}</style>
    </section>
  );
}

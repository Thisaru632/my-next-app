"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Snackbar, Alert, Dialog } from '@mui/material';
import { TrendingFlat, Loop } from '@mui/icons-material';
import Image from 'next/image';
import AuthModal from '../AuthModal';
import RouteViewer from '../RouteViewer';
import NearbyViewer from '../NearbyViewer';
import { PolicyDialog } from '../PolicyDialog';
import { CloseConfirmDialog } from '../CloseConfirmDialog';
import { LoginRequiredDialog } from '../LoginRequiredDialog';
import { CallPopupDialog } from '../CallPopupDialog';
import { DropHireSuggestionDialog } from '../DropHireSuggestionDialog';
import { PersonalDialog } from '../PersonalDialog';
import { VehiclePhotosDialog } from '../VehiclePhotosDialog';
import { DateTimePickerDialog } from '../DateTimePickerDialog';
import { DayPickerDialog } from '../DayPickerDialog';
import { VehicleModelDialog, TripTypeDialog, PromoDialog, ProvinceBlockDialog } from './EmbedBookingDialogs';
import { CustomCalendar } from '../CustomCalendar';
import { useHeroBooking } from '../useHeroBooking';
import { BookingFormCard } from './EmbedBookingFormCard';
import { TripSummaryCard } from './EmbedTripSummaryCard';

const SLIDES = [
  { src: "/hero/srilanka-hill-country.jpg", alt: "Sri Lanka Hill Country — Nine Arch Bridge" },
  { src: "/hero/srilanka-beach.jpg", alt: "Sri Lanka Beach — Southern Coast" },
  { src: "/hero/srilanka-mountains.jpg", alt: "Sri Lanka Mountains — Misty Highlands" },
  { src: "/hero/srilanka-culture.jpg", alt: "Sri Lanka Culture — Kandy Perahera" },
  { src: "/hero/srilanka-wildlife.jpg", alt: "Sri Lanka Wildlife — Yala Leopard" },
  { src: "/hero/srilanka-city.jpg", alt: "Sri Lanka City — Colombo Skyline" },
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
    if (location.pathname.replace(/\/$/,'') !== '/embed/booking' || new URLSearchParams(location.search).get('view') !== 'ride') return;
    setRide(true);
    function shift(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== 'https://senucabs.com' || event.data?.type !== 'ride:scroll') return;
      const box = document.getElementById('trip-summary-section');
      if (!box || !box.parentElement || !Number.isFinite(event.data.y)) return;
      const max = box.parentElement.clientHeight - box.offsetHeight - 10;
      box.style.transform = 'translateY(' + (innerWidth >= 760 ? Math.max(0,Math.min(max,event.data.y)) : 0) + 'px)';
    }
    window.addEventListener('message',shift);
    return () => window.removeEventListener('message',shift);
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
      const n = (prev + 1) % SLIDES.length;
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
    <section data-ride={ride ? "on" : undefined}
      className="relative w-full overflow-hidden transition-all duration-500 ease-in-out hero-container flex flex-col"
      style={{ minHeight: "100dvh", background: "#071d24" }}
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
                    ? "translate3d(0, -3%, 0) scale(1.04)"
                    : "translate3d(0, 4%, 0) scale(1.08)",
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
                  background: "linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(15,23,28,0.42) 50%, rgba(10,18,22,0.72) 100%)",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* HERO CONTENT */}
      <div className="relative flex-grow flex flex-col items-center justify-center px-4 pt-16 sm:pt-40 pb-20 text-center transition-opacity duration-500 overflow-x-hidden" style={{ zIndex: 10, opacity: firstImageLoaded ? 1 : 0 }}>
        <div className="w-full max-w-4xl mx-auto">
          {/* Headline */}
          <div className="mb-4 sm:mb-6 px-4" style={{ animation: "fadeInUp 1s ease-out" }}>
            <h1 className="text-white font-semibold tracking-tight mb-2" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(1.7rem, 6vw, 4.5rem)", lineHeight: 1.1, textShadow: "0 4px 24px rgba(0,0,0,0.6)" }}>SENU TOURS</h1>
            <p className="text-white uppercase leading-relaxed mx-auto max-w-sm sm:max-w-lg" style={{ fontFamily: "'Montserrat', sans-serif", fontWeight: 400, letterSpacing: "0.08em", fontSize: "clamp(0.6rem, 2vw, 0.95rem)", textShadow: "0 2px 10px rgba(0,0,0,0.5)", opacity: 0.95 }}>
              Your Home, Your Journey, Your Hospitality Haven
            </p>
          </div>

          {/* Form and Summary */}
          <div className="flex flex-col lg:flex-row justify-center items-start gap-6 sm:gap-4 mt-2 mb-4 w-full" style={{ animation: "fadeInUp 1s ease-out 0.3s both" }}>
            <BookingFormCard booking={h} />
            {ride && <style>{`
              @media(min-width:760px){
                #sc-book [data-ride] .max-w-4xl {max-width:1100px!important}
                #sc-book [data-ride] .max-w-4xl > .flex {display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
              }
              @media(max-width:759px){
                #sc-book [data-ride] .max-w-4xl > .flex {display:flex!important;flex-direction:column!important}
              }
            `}</style>}
            <div id="trip-summary-section" className="w-full lg:w-auto">
              <TripSummaryCard booking={h} />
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
        <div style={{padding:'26px 22px',textAlign:'center',maxWidth:400,color:'#171717',background:'white',fontFamily:'Arial,sans-serif',position:'relative'}}>
          <button style={{position:'absolute',right:16,top:8,fontSize:23}} aria-label="Close" onClick={h.handleClosePersonalDialog}>×</button>
          <b style={{background:'#ffa900',borderRadius:'50%',display:'inline-block',width:48,lineHeight:'48px',fontSize:28}}>✓</b>
          <h2 id="ride-thanks" style={{fontWeight:800,fontSize:27}}>Thank You!</h2>
          <p>Your booking request has been received. Our team will contact you to confirm your ride.</p>
          {rideRef && <div style={{background:'#ffecd0',padding:12,margin:'16px 0',borderRadius:12,overflowWrap:'anywhere'}}>Booking Reference
            <strong style={{display:'block',fontSize:20,userSelect:'all'}}>{rideRef}</strong>
            <button onClick={async()=>{try {await navigator.clipboard.writeText(rideRef);setCopied(true)} catch {window.prompt('Copy your reference',rideRef)}}}>{copied?'Copied':'Copy reference'}</button>
          </div>}
          <button style={{background:'#ffa800',width:'100%',borderRadius:10,padding:13,color:'black',fontWeight:700}} onClick={h.downloadTripSummary}>Download Trip Summary</button>
          <a href="tel:+94702787787" style={{display:'block',border:'1px solid',marginTop:10,borderRadius:10,padding:12,fontWeight:700}}>Call 070 278 7787</a>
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

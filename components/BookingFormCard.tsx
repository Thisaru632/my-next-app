"use client";

import React from 'react';
import Image from 'next/image';
import { CalendarMonth, Redeem as GiftIcon, TrendingFlat, Loop } from '@mui/icons-material';
import { LocationInput } from './LocationInput';
import { useHeroBooking } from './useHeroBooking';

const vehicleTypes = [
  { name: 'Car', icon: '/car.png' },
  { name: 'Van', icon: '/van.png' },
  { name: 'Bus', icon: '/school-bus (1).png' },
  { name: 'SUV', icon: '/suv.png' },
];

interface BookingFormCardProps {
  booking: ReturnType<typeof useHeroBooking>;
}

export function BookingFormCard({ booking: h }: BookingFormCardProps) {
  const [isClient, setIsClient] = React.useState(false);
  React.useEffect(() => { setIsClient(true); }, []);

  return (
    <div
      className="booking-form-card w-full max-w-md rounded-xl px-4 sm:px-5 py-4 sm:py-5 text-left shadow-lg"
      style={{
        background: "linear-gradient(155deg, #064e3b 0%, #0f172a 100%)",
        border: "1px solid rgba(252, 211, 77, 0.35)",
        flexShrink: 0,
      }}
    >
      <div className="mb-3">
        <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300">
          Instant Fare Estimate
        </span>
        <h3 className="text-lg sm:text-xl font-extrabold text-white leading-tight mt-0.5">
          Get a fare estimate
        </h3>
        <p className="hidden sm:block text-xs text-emerald-100/80 mt-0.5">
          Choose vehicle &amp; plan your trip
        </p>
      </div>

      {/* Promo Button */}
      {(isClient && !h.appliedPromo && !h.isOfferClaimed) && (
        <div style={{ display: "flex", justifyContent: "flex-start", marginTop: "0px", marginBottom: "10px" }}>
          <button type="button"
            onClick={() => h.setOpenPromoDialog(true)}
            style={{ background: "rgba(251, 191, 36, 0.12)", border: "1px solid rgba(252, 211, 77, 0.35)", color: "#fcd34d", fontFamily: "'Montserrat', sans-serif", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer", padding: "4px 12px", display: "flex", alignItems: "center", gap: "6px", borderRadius: "9999px" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(251, 191, 36, 0.22)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(251, 191, 36, 0.12)"; }}
          >
            <GiftIcon style={{ fontSize: '16px', color: '#fcd34d' }} /> Add promo code
          </button>
        </div>
      )}

      {/* Trip Type Selection */}
      <div className="mb-3.5">
        <div className="flex gap-1.5 p-1 bg-white/10 rounded-lg border border-white/20">
          <button 
            type="button"
            onClick={() => h.handleTripTypeSelect('Drop')}
            style={{ 
              flex: 1, 
              padding: "0.5rem 0.5rem", 
              borderRadius: "7px", 
              border: "none",
              background: h.formData.tripType === 'Drop' ? "linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)" : "transparent",
              boxShadow: h.formData.tripType === 'Drop' ? "0 4px 12px rgba(245,158,11,0.3)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
              fontFamily: "'Montserrat', sans-serif", fontSize: "0.78rem", fontWeight: 800,
              color: h.formData.tripType === 'Drop' ? "#020617" : "#e2e8f0",
              cursor: "pointer",
              transition: "all 0.25s ease"
            }}
          >
            <TrendingFlat style={{ fontSize: '1.05rem' }} /> Single Drop
          </button>
          <button 
            type="button"
            onClick={() => h.handleTripTypeSelect('Return')}
            style={{ 
              flex: 1, 
              padding: "0.5rem 0.5rem", 
              borderRadius: "7px", 
              border: "none",
              background: h.formData.tripType === 'Return' ? "linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)" : "transparent",
              boxShadow: h.formData.tripType === 'Return' ? "0 4px 12px rgba(245,158,11,0.3)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
              fontFamily: "'Montserrat', sans-serif", fontSize: "0.78rem", fontWeight: 800,
              color: h.formData.tripType === 'Return' ? "#020617" : "#e2e8f0",
              cursor: "pointer",
              transition: "all 0.25s ease"
            }}
          >
            <Loop style={{ fontSize: '1.05rem' }} /> Return Trip
          </button>
        </div>
      </div>



      {/* Route Timeline */}
      <div className="mb-3">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1.5">ROUTE</label>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 0 }}>
          <div style={{ position: "absolute", left: "10px", top: "16px", bottom: "16px", width: "2px", background: "linear-gradient(to bottom, #34d399, #fcd34d, #f87171)", borderRadius: "2px", zIndex: 0 }} />
          {/* Pickup */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.45rem", position: "relative", zIndex: 50 }}>
            <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#10b981", border: "2px solid rgba(255,255,255,0.85)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "white" }} />
            </div>
            <div style={{ position: 'relative', flex: 1 }}>
              <LocationInput
                value={h.formData.pickupLocation} onChange={(val) => h.handleChange('pickupLocation', val)}
                onSelect={(lat, lon) => { const coords = { lat, lon }; h.setPickupCoords(coords); if (h.formData.tripType === 'Return') h.setDropoffCoords(coords); }}
                onManualType={() => { h.setPickupCoords(null); if (h.formData.tripType === 'Return') h.setDropoffCoords(null); }}
                placeholder="From"
                inputStyle={{ flex: 1, padding: "0.5rem 2rem 0.5rem 0.75rem", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "8px", color: "#ffffff", fontFamily: "'Montserrat', sans-serif", fontSize: "0.78rem", outline: "none" }}
                onFocusStyle={{ background: "rgba(255,255,255,0.16)", border: "1px solid #fcd34d" }}
                onBlurStyle={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)" }}
                showMyLocation={true}
                showMapIcon={false}
              />
              <button onClick={h.addDestination} title="Add Stop" style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', width: '22px', height: '22px', borderRadius: '6px', background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)', border: 'none', color: '#020617', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '1.05rem', fontWeight: 800, zIndex: 10, transition: 'all 0.2s ease', padding: 0, lineHeight: 1 }}
                onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.9'; }} onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}>+</button>
            </div>
          </div>
          {/* Stops */}
          {h.formData.destinations.map((destObj, index) => (
            <div key={destObj.id} style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.45rem", position: "relative", zIndex: 40 - index }}>
              <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#f59e0b", border: "2px solid rgba(255,255,255,0.85)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.6rem", color: "#020617", fontWeight: 800 }}>{index + 1}</div>
              <LocationInput value={destObj.address} onChange={(val) => h.updateDestination(destObj.id, val)} onSelect={(lat, lon) => h.setStopCoords((prev) => ({ ...prev, [destObj.id]: { lat, lon } }))} placeholder={`Stop ${index + 1}`}
                inputStyle={{ flex: 1, padding: "0.5rem 0.75rem", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "8px", color: "#ffffff", fontFamily: "'Montserrat', sans-serif", fontSize: "0.78rem", outline: "none" }}
                onFocusStyle={{ background: "rgba(255,255,255,0.16)", border: "1px solid #fcd34d" }} onBlurStyle={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)" }} showMyLocation={true} />
              {!(h.formData.tripType === 'Return' && index === 0) && (
                <button onClick={(e) => { e.stopPropagation(); h.removeDestination(destObj.id); }} style={{ flexShrink: 0, width: "22px", height: "22px", borderRadius: "50%", border: "1px solid rgba(248,113,113,0.5)", background: "rgba(239,68,68,0.2)", color: "#fca5a5", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700 }}>✕</button>
              )}
            </div>
          ))}
          {/* Dropoff */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", position: "relative", zIndex: 1 }}>
            <div style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#ef4444", border: "2px solid rgba(255,255,255,0.85)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "white" }} />
            </div>
            <LocationInput
              value={h.formData.tripType === 'Return' ? 'Same as From Location' : h.formData.dropoffLocation}
              onChange={(val) => h.handleChange('dropoffLocation', val)}
              onSelect={(lat, lon) => h.setDropoffCoords({ lat, lon })}
              onManualType={() => { h.setDropoffCoords(null); }}
              placeholder="To" disabled={h.formData.tripType === 'Return'}
              inputStyle={{ flex: 1, padding: "0.5rem 0.75rem", background: h.formData.tripType === 'Return' ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "8px", color: h.formData.tripType === 'Return' ? "#94a3b8" : "#ffffff", fontFamily: "'Montserrat', sans-serif", fontSize: "0.78rem", outline: "none", fontWeight: h.formData.tripType === 'Return' ? 600 : 400 }}
              onFocusStyle={{ background: "rgba(255,255,255,0.16)", border: "1px solid #fcd34d" }}
              onBlurStyle={{ background: h.formData.tripType === 'Return' ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)" }}
              showMyLocation={h.formData.tripType !== 'Return'}
            />
          </div>
        </div>
      </div>

      {/* Date + Days */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200">PICKUP DATE &amp; TIME</label>
          <div style={{ position: 'relative' }}>
            <CalendarMonth style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '1rem', color: '#fcd34d', pointerEvents: 'none', zIndex: 1 }} />
            <div onClick={() => { if (h.formData.dateTime) { const parts = h.formData.dateTime.split('T'); h.setTempDate(parts[0]); h.setTempTime(parts[1] || ""); } else { h.setTempDate(""); h.setTempTime(""); } h.setPickerStep(0); h.setOpenDateTimePicker(true); }}
              style={{ width: "100%", padding: "0.55rem 0.75rem 0.55rem 2.15rem", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "8px", color: h.formData.dateTime ? "#ffffff" : "#94a3b8", fontFamily: "'Montserrat', sans-serif", fontSize: "0.75rem", cursor: 'pointer', display: 'flex', alignItems: 'center', minHeight: '38px' }}>
              {h.formData.dateTime ? (() => { const hasTime = h.formData.dateTime.includes('T'); const dt = new Date(h.formData.dateTime); const datePart = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); return hasTime ? datePart + ' - ' + dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : datePart; })() : 'Select Date & Time'}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200">DAYS</label>
          <div onClick={() => { if (h.formData.tripType !== 'Drop') { h.setTempDays(h.formData.numberOfDays || 1); h.setOpenDayPicker(true); } }}
            style={{ width: "100%", padding: "0.55rem 0.75rem", background: h.formData.tripType === 'Drop' ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "8px", color: h.formData.tripType === 'Drop' ? "#94a3b8" : "#ffffff", fontFamily: "'Montserrat', sans-serif", fontSize: "0.75rem", cursor: h.formData.tripType === 'Drop' ? "not-allowed" : "pointer", opacity: h.formData.tripType === 'Drop' ? 0.65 : 1, display: 'flex', alignItems: 'center', minHeight: '38px' }}>
            {h.formData.tripType === 'Drop' ? '0 Days' : (h.formData.numberOfDays ? `${h.formData.numberOfDays} ${h.formData.numberOfDays === 1 ? 'Day' : 'Days'}` : 'Select Days')}
          </div>
        </div>
      </div>


      {/* Vehicle Type Selection */}
      <div className="mb-2">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-200 mb-1.5">SELECT VEHICLE</label>
        <div className="grid grid-cols-4 gap-2">
          {vehicleTypes.map((vehicle) => (
            <button key={vehicle.name} onClick={() => h.handleVehicleCardClick(vehicle.name)}
              style={{ background: h.formData.vehicleType === vehicle.name ? "#ffffff" : "rgba(255,255,255,0.92)", border: h.formData.vehicleType === vehicle.name ? "2px solid #fbbf24" : "1px solid rgba(255,255,255,0.5)", borderRadius: "10px", padding: "0.45rem 0.2rem", cursor: "pointer", transition: "all 0.2s ease", position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", boxShadow: h.formData.vehicleType === vehicle.name ? "0 4px 14px rgba(251,191,36,0.35)" : "0 2px 6px rgba(0,0,0,0.15)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#ffffff"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = h.formData.vehicleType === vehicle.name ? "#ffffff" : "rgba(255,255,255,0.92)"; e.currentTarget.style.transform = "translateY(0)"; }}
            >
              <div style={{ width: "24px", height: "24px", marginBottom: "0.2rem", position: "relative" }}>
                <Image src={vehicle.icon} alt={vehicle.name} fill style={{ objectFit: "contain" }} sizes="32px" />
              </div>
              <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: "0.62rem", fontWeight: 700, color: "#0f172a" }}>{vehicle.name}</div>
              {h.formData.vehicleType === vehicle.name && <div style={{ position: "absolute", top: "2px", right: "4px", color: "#047857", fontSize: "0.7rem", fontWeight: 800 }}>✓</div>}
            </button>
          ))}
        </div>
      </div>


      {/* Mobile View Summary Button */}
      <div className="lg:hidden mt-4" style={{ textAlign: "center" }}>
        <button 
          onClick={() => {
            if (!h.formData.vehicleName) {
              h.setSnackbarMessage('Please select a vehicle model before viewing the summary.');
              h.setSnackbarSeverity('warning');
              h.setSnackbarOpen(true);
              return;
            }
            document.getElementById('trip-summary-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          style={{ 
            width: "100%", padding: "0.7rem", borderRadius: "8px", 
            border: "none", background: "linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)", 
            color: "#020617", fontFamily: "'Montserrat', sans-serif", 
            fontSize: "0.82rem", fontWeight: 800, cursor: "pointer", 
            display: "flex", alignItems: "center", justifyContent: "center", gap: "8px"
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 13l5 5 5-5M7 6l5 5 5-5"/></svg>
          View Trip Summary
        </button>
      </div>

    </div>
  );
}

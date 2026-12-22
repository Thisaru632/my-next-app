"use client";

import React from 'react';
import { IconButton } from '@mui/material';
import { Visibility, Map as MapIcon, MyLocation as MyLocationIcon, RemoveCircle, AddCircle } from '@mui/icons-material';
import { Car, CreditCard, Gauge, MapPin, Navigation, Send, Users } from 'lucide-react';
import { useHeroBooking } from './useHeroBooking';

interface TripSummaryCardProps {
  booking: ReturnType<typeof useHeroBooking>;
}

export function TripSummaryCard({ booking: h }: TripSummaryCardProps) {
  const [tooltip, setTooltip] = React.useState({ show: false, msg: '' });

  if (!h.formData.pickupLocation) {
    return null;
  }

  return (
    <div
      className="w-full lg:max-w-xs xl:max-w-sm rounded-xl bg-white/95 backdrop-blur-md border border-white/60 shadow-lg overflow-hidden text-left"
      style={{ alignSelf: "flex-start" }}
    >
      {/* Emerald-to-Navy Header Bar (Matching Sri Padaya Vehicle Card) */}
      <div
        className="px-3.5 py-2.5 text-white flex items-center justify-between gap-2"
        style={{ background: "linear-gradient(135deg, #064e3b 0%, #0f172a 100%)" }}
      >
        <div>
          <span className="block text-[9px] font-bold uppercase tracking-widest text-amber-300 leading-none">
            Instant Estimate
          </span>
          <h3 className="text-sm font-extrabold leading-tight mt-0.5">
            Trip Summary
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-amber-200">
          <Navigation className="w-3 h-3 text-amber-300" />
          {h.formData.tripType || 'Trip'}
        </span>
      </div>

      <div className="p-3.5 space-y-2.5">
        <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Navigation className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">Trip Type</div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">{h.formData.tripType}</div>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Car className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">Selected Vehicle</div>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{h.formData.vehicleType} — {h.formData.vehicleName}</div>
              <button onClick={() => { h.setPhotosVehicle(h.formData.vehicleName); h.setOpenPhotosDialog(true); }} style={{ padding: '2px 7px', fontSize: '0.62rem', background: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: '6px', color: '#047857', cursor: 'pointer', fontWeight: 700, textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#047857'; e.currentTarget.style.color = '#fff'; }} onMouseLeave={(e) => { e.currentTarget.style.background = '#ecfdf5'; e.currentTarget.style.color = '#047857'; }}>
                <Visibility sx={{ fontSize: '0.8rem' }} /> View
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Users className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">Capacity Details</div>
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">
              {h.formData.maxPersons > 0 ? `Max ${h.formData.maxPersons} Persons` : '—'}{h.formData.maxPersons > 0 && h.formData.maxBags > 0 && ' • '}{h.formData.maxBags > 0 && `Max ${h.formData.maxBags} Bags`}
            </div>
          </div>
        </div>

        {h.matchedPackage && (
          <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
              <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
              Package Allowances
            </div>
            <div style={{ padding: '6px 8px', background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.7rem', color: '#0f172a', fontFamily: "'Montserrat', sans-serif" }}>
              {h.formData.vehicleType !== 'SUV' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}><span style={{ color: '#475569' }}>Extra KM Rate:</span><span style={{ fontWeight: 700 }}>LKR {h.matchedPackage?.extraKMRate || 0}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#475569' }}>{(h.formData.tripType === 'Drop' || h.formData.tripType === 'One Way') ? 'Waiting Hour Rate:' : 'Extra Hour Rate:'}</span><span style={{ fontWeight: 700 }}>LKR {h.matchedPackage?.extraHrRate1 || 0}</span></div>
                </>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', borderTop: '1px dashed #cbd5e1', paddingTop: '6px' }}>
                <span style={{ color: '#047857', fontWeight: 700, fontSize: '0.65rem' }}>{(h.formData.tripType === 'Drop' || h.formData.tripType === 'One Way') ? 'ADD WAITING HOURS:' : 'ADD EXTRA HOURS:'}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <IconButton size="small" onClick={() => h.handleChange('additionalHours', Math.max(0, (Number(h.formData.additionalHours) || 0) - 1))} sx={{ padding: '1px', border: '1.2px solid #047857', color: '#047857', opacity: (Number(h.formData.additionalHours) || 0) <= 0 ? 0.4 : 1 }} disabled={(Number(h.formData.additionalHours) || 0) <= 0}><RemoveCircle sx={{ fontSize: '15px' }} /></IconButton>
                  <input type="number" value={h.formData.additionalHours === 0 ? "" : h.formData.additionalHours} onChange={(e) => h.handleChange('additionalHours', e.target.value === "" ? 0 : Math.max(0, parseInt(e.target.value) || 0))} style={{ width: '30px', height: '22px', textAlign: 'center', background: '#ffffff', border: '1.2px solid #cbd5e1', borderRadius: '4px', fontFamily: "'Montserrat', sans-serif", fontSize: '0.78rem', fontWeight: 800, color: '#047857', outline: 'none' }} />
                  <IconButton size="small" onClick={() => h.handleChange('additionalHours', (Number(h.formData.additionalHours) || 0) + 1)} sx={{ padding: '1px', border: '1.2px solid #047857', color: '#047857' }}><AddCircle sx={{ fontSize: '15px' }} /></IconButton>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5 flex items-start gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Gauge className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 leading-none">Route Distance</div>
            {h.routeLoading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                <div style={{ width: '10px', height: '10px', border: '1.5px solid rgba(4,120,87,0.25)', borderTop: '1.5px solid #047857', borderRadius: '50%', animation: 'loc-spin 0.7s linear infinite' }} />
                <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.74rem', color: '#047857', fontWeight: 600 }}>Calculating...</span>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap', marginTop: '3px' }}>
                  <div className="text-sm font-extrabold text-slate-900">{h.routeDistance ? Math.ceil(h.routeDistance / 1000) : '0'} km</div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button onClick={h.handleViewDirections} disabled={!h.routeDistance} style={{ padding: '2px 7px', fontSize: '0.62rem', background: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: '6px', color: '#047857', cursor: h.routeDistance ? 'pointer' : 'not-allowed', opacity: h.routeDistance ? 1 : 0.45, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                      <MapIcon sx={{ fontSize: '0.8rem' }} /> View
                    </button>
                    <button onClick={() => { if (h.routeDistance) h.setOpenNearbyViewer(true); }} disabled={!h.routeDistance} style={{ padding: '2px 7px', fontSize: '0.62rem', background: '#eff6ff', border: '1px solid #93c5fd', borderRadius: '6px', color: '#1d4ed8', cursor: h.routeDistance ? 'pointer' : 'not-allowed', opacity: h.routeDistance ? 1 : 0.45, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                      <MyLocationIcon sx={{ fontSize: '0.8rem' }} /> Nearby
                    </button>
                  </div>
                </div>
                {h.routeDuration !== null && <div className="text-[11px] text-slate-600 mt-0.5">Est. Drive: {h.routeDuration >= 3600 ? `${Math.floor(h.routeDuration / 3600)}h ${Math.round((h.routeDuration % 3600) / 60)}m` : `${Math.round(h.routeDuration / 60)} min`}</div>}
                {h.matchedPackage && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', marginTop: '3px' }}>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700"><MapPin className="w-3 h-3" /> {h.matchedPackage.hrs} Free Hours Included</div>
                    {Number(h.formData.additionalHours) > 0 && <div className="text-[11px] font-semibold text-emerald-700">+ {h.formData.additionalHours} Extra Hours (@ LKR {h.matchedPackage?.extraHrRate1 || 0}/h)</div>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        {h.formData.pickupLocation && h.formData.dropoffLocation && 
         (h.formData.tripType !== 'Return' || h.formData.destinations.some(d => d.address.trim())) && 
         (h.formData.vehicleType === 'SUV' || h.formData.tripType) && (
          <div id="booking-summary-rate-area" style={{ marginTop: '6px', padding: '12px', background: 'rgba(13,148,136,0.06)', borderRadius: '12px', border: '1px solid rgba(13,148,136,0.15)' }}>
            <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.7rem', color: '#0d9488', fontWeight: 800, textTransform: 'uppercase', marginBottom: '3px' }}>{h.formData.vehicleType === 'SUV' || (h.formData.vehicleType === 'Bus' && h.distanceInKm >= h.minKmRequired) || h.totalPrice === 0 ? 'Booking Request' : 'Total Estimate'}</div>
            {/* Pricing Details */}
            {((h.formData.vehicleType === 'Bus' && h.formData.tripType === 'Drop' && h.distanceInKm >= h.minKmRequired) || h.formData.vehicleType === 'SUV' || h.totalPrice === 0) ? (
              <div style={{ marginTop: '6px' }}>
                <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '1.3rem', fontWeight: 800, color: '#0d9488' }}>Price on Request</span>
                <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.68rem', color: '#3b82f6', lineHeight: 1.5, marginTop: '8px', padding: '10px 12px', background: 'rgba(59,130,246,0.05)', borderRadius: '8px', border: '1px solid rgba(59,130,246,0.2)' }}>
                  Submit the request and our team will contact you with the best rate.
                </div>
              </div>
            ) : (
              <>
                {h.appliedPromo && h.discountAmount > 0 ? (
                  <div style={{ marginTop: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.85rem', fontWeight: 600, color: '#6b7280', textDecoration: 'line-through' }}>LKR {(h.rawTotalPrice + h.nightSurcharge).toLocaleString()}</span>
                      <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '1px 5px', borderRadius: '4px' }}>{h.appliedPromo.discountType === 'Percentage' ? `-${h.appliedPromo.discountValue}%` : `- LKR ${h.appliedPromo.discountValue.toLocaleString()}`} OFF</span>
                    </div>
                    <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '1.35rem', fontWeight: 800, color: '#0d9488' }}>LKR {h.totalPrice.toLocaleString()}</span>
                    <div style={{ marginTop: '2px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '1px 8px', background: '#ef4444', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.05em', boxShadow: '0 2px 8px rgba(239, 68, 68, 0.2)' }}>💵 CASH</div>
                    </div>
                    <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.65rem', color: '#10b981', fontWeight: 600, marginTop: '2px' }}>Promo applied: {h.appliedPromo.code} (Saved LKR {h.discountAmount.toLocaleString()})</div>
                  </div>
                ) : (
                  <div style={{ marginTop: '6px' }}>
                    <span style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '1.3rem', fontWeight: 800, color: '#0d9488' }}>LKR {h.totalPrice.toLocaleString()}</span>
                    <div style={{ marginTop: '2px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '1px 8px', background: '#ef4444', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.05em', boxShadow: '0 2px 8px rgba(239, 68, 68, 0.2)' }}>💵 CASH</div>
                    </div>
                    {h.appliedPromo && (
                      <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.65rem', color: '#6b7280', fontWeight: 600, marginTop: '4px' }}>
                        Promo "{h.appliedPromo.code}" is valid only for {h.appliedPromo.applicableVehicle === 'All' ? 'any vehicle' : h.appliedPromo.applicableVehicle}.
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
                {/* h.extraKmDetail && <div style={{ marginTop: '3px', padding: '5px 8px', background: 'rgba(13,148,136,0.06)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.6rem', color: '#4b5563', fontWeight: 600 }}>Extra KM: {h.extraKmDetail.km} km @ LKR {h.matchedPackage?.extraKMRate}/km</span><span style={{ fontSize: '0.65rem', color: '#0d9488', fontWeight: 700 }}>+ LKR {h.extraKmDetail.cost.toLocaleString()}</span></div> */}
                {Number(h.formData.additionalHours) > 0 && <div style={{ marginTop: '3px', padding: '5px 8px', background: 'rgba(13,148,136,0.06)', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.6rem', color: '#4b5563', fontWeight: 600 }}>Extra Hours: {h.formData.additionalHours}h @ LKR {h.matchedPackage?.extraHrRate1 || 0}/h</span><span style={{ fontSize: '0.65rem', color: '#0d9488', fontWeight: 700 }}>+ LKR {(h.formData.additionalHours * (h.matchedPackage?.extraHrRate1 || 0)).toLocaleString()}</span></div>}

                <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.65rem', color: '#6b7280', marginTop: '3px' }}>*Actual price may vary based on route changes.</div>
                {h.routeDistance !== null && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                    {h.minKmRequired > h.distanceInKm && (
                      <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.68rem', color: '#0f766e', lineHeight: 1.5, padding: '10px 12px', background: 'rgba(13,148,136,0.05)', borderRadius: '8px', border: '1px solid rgba(13,148,136,0.2)' }}>
                        <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ fontSize: '0.9rem' }}>ℹ️</span> Package Policy Notice</div>
                        For a {h.formData.numberOfDays}-day reservation, the minimum package starts from <strong>{h.minKmRequired} km</strong>.
                      </div>
                    )}
                    <div style={{ fontFamily: "'Montserrat', sans-serif", fontSize: '0.68rem', color: '#3b82f6', lineHeight: 1.5, padding: '10px 12px', background: 'rgba(59,130,246,0.05)', borderRadius: '8px', border: '1px solid rgba(59,130,246,0.2)' }}>
                      <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ fontSize: '0.9rem' }}>✅</span> Next Steps</div>
                      Please submit your request. Our team will contact you to confirm your booking.
                    </div>
                  </div>
                )}
            {Number(h.formData.numberOfDays) > 5 && (
              <div style={{ marginTop: '1rem', padding: '12px', background: 'rgba(13,148,136,0.06)', borderRadius: '10px', border: '1.5px solid rgba(13,148,136,0.2)', fontFamily: "'Montserrat', sans-serif", fontSize: '0.72rem', color: '#0d9488', fontWeight: 600, textAlign: 'left', lineHeight: 1.5 }}>
                ℹ️ This trip is more than 5 days. Because we have to clarify some things with you, don't worry—just submit this request and our team will contact you shortly.
              </div>
            )}
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button onClick={() => h.setOpenPolicyDialog(true)} style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '0.72rem', fontFamily: "'Montserrat', sans-serif", fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#0d9488')} onMouseLeave={(e) => (e.currentTarget.style.color = '#6b7280')}>
                Privacy Policies & Terms and Conditions
              </button>
            </div>
            <div style={{ marginTop: "1rem", position: 'relative' }}>
              {tooltip.show && (
                <div style={{ 
                  position: 'absolute', 
                  bottom: 'calc(100% + 10px)', 
                  left: '50%', 
                  transform: 'translateX(-50%)', 
                  background: '#ef4444', 
                  color: '#fff', 
                  padding: '8px 14px', 
                  borderRadius: '10px', 
                  fontSize: '0.75rem', 
                  fontWeight: 700, 
                  boxShadow: '0 10px 25px rgba(239, 68, 68, 0.25)', 
                  whiteSpace: 'nowrap', 
                  zIndex: 1000, 
                  pointerEvents: 'none',
                  animation: 'tooltipBounce 0.3s ease-out'
                }}>
                  <style>{`
                    @keyframes tooltipBounce {
                      0% { transform: translateX(-50%) scale(0.8); opacity: 0; }
                      50% { transform: translateX(-50%) scale(1.05); }
                      100% { transform: translateX(-50%) scale(1); opacity: 1; }
                    }
                  `}</style>
                  {tooltip.msg}
                  <div style={{ 
                    position: 'absolute', 
                    top: '100%', 
                    left: '50%', 
                    transform: 'translateX(-50%)', 
                    borderLeft: '7px solid transparent', 
                    borderRight: '7px solid transparent', 
                    borderTop: '7px solid #ef4444' 
                  }} />
                </div>
              )}
              {(() => {
                const handleBtnClick = () => {
                  const missing = [];
                  if (!h.formData.vehicleName) missing.push("Vehicle");
                  if (!h.formData.dateTime) missing.push("Date & Time");
                  if (h.formData.tripType !== 'Drop' && !h.formData.numberOfDays) missing.push("Trip Duration");

                  if (missing.length > 0) {
                    setTooltip({ show: true, msg: `⚠️ Please select ${missing.join(", ")}` });
                    setTimeout(() => setTooltip({ show: false, msg: '' }), 3500);
                    return;
                  }
                  h.handleRequestBooking();
                };

                return (
                  <button onClick={handleBtnClick} className="inline-flex items-center justify-center gap-2 w-full rounded-lg font-extrabold text-xs sm:text-sm shadow-lg transition-all cursor-pointer"
                    style={{ padding: "0.75rem 1.25rem", background: "linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)", color: "#020617", border: "none" }}
                    onMouseEnter={(e) => { e.currentTarget.style.filter = "brightness(1.06)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.filter = "none"; e.currentTarget.style.transform = "translateY(0)"; }}
                  ><Send className="w-4 h-4" /> Request Booking</button>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

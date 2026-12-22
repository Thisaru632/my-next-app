 "use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useUser } from '@/context/UserContext';
import { useJsApiLoader } from '@react-google-maps/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { API_ENDPOINTS } from '@/config/api';

const GOOGLE_MAPS_API_KEY = "AIzaSyD-hNAm1fnevgihbvtPVY8O0SuzOzK_Msc";
const LIBRARIES: ("places" | "geometry" | "drawing" | "visualization")[] = ["places", "geometry"];

interface PromoCode {
  _id: string; code: string; discountType: 'Percentage' | 'Fixed Amount';
  discountValue: number; applicableVehicle: string; status: string;
  validFrom: string | null; validTo: string | null;
}

export interface LatLon { lat: string; lon: string; }

export interface RateCard {
  _id: string; type: string; vehicle: string; days: number; km: number;
  hrs: number; ratePercent: string; rateAmount: number; extraKMRate: number;
  extraHrRate1: number; extraHrRate2: number; category?: string; status: string;
}

export interface RateAdjustment {
  _id: string; vehicle: string; type: string; category?: string; days?: string; hrs?: string; percentage: number;
  fixedAmount?: number; adjustmentType?: 'percentage' | 'fixed';
  minKm?: number;
  maxKm?: number;
  validFrom: string | null; validTo: string | null;
  lastUpdated: string;
}

const sampleVehicles = {
  Car: {
    models: [
      { name: 'Alto', description: 'Compact & Efficient', maxPersons: 3, maxBags: 2 },
      { name: 'Wagon R', description: 'Spacious Interior', maxPersons: 3, maxBags: 2 },
      { name: 'Aqua', description: 'Hybrid Technology', maxPersons: 4, maxBags: 2 },
      { name: 'Axio', description: 'Premium Comfort', maxPersons: 4, maxBags: 2 },
    ]
  },
  Van: {
    models: [
      { name: 'KDH High Roof', description: 'Extra headroom', maxPersons: 14, maxBags: 5 },
      { name: 'KDH Flat Roof', description: 'Classic style', maxPersons: 9, maxBags: 4 },
      { name: 'Mini Van', description: 'Compact & comfortable', maxPersons: 6, maxBags: 3 },
      { name: 'Dual AC Van', description: 'Dual climate control', maxPersons: 9, maxBags: 4 },
      { name: 'NON AC VAN', description: 'Budget friendly', maxPersons: 14, maxBags: 4 },
    ]
  },
  Bus: {
    models: [
      { name: 'AC 32 Seater', description: 'Premium air conditioned bus', maxPersons: 32, maxBags: 10 },
      { name: 'Non AC 32 Seater', description: 'Spacious economical bus', maxPersons: 32, maxBags: 10 },
      { name: 'AC 29 Seater', description: 'Air conditioned comfort', maxPersons: 29, maxBags: 8 },
      { name: 'Non AC 29 Seater', description: 'Economical choice', maxPersons: 29, maxBags: 8 },
    ]
  },
  SUV: {
    models: [
      { name: 'Vezel', description: 'Modern Crossover', maxPersons: 4, maxBags: 3 },
    ]
  },
};

// No passenger details, addresses or booking identifiers enter Analytics.
function trackBookingStep(event: 'booking_started' | 'fare_estimate' | 'price_on_request' | 'generate_lead') {
  try {
    if (/^\/(staff|admin)(\/|$)/i.test(location.pathname)) return;
    if (window.parent !== window && location.pathname.startsWith('/embed/booking')) {
      // Only the owning page records the event, keeping its acquisition session.
      window.parent.postMessage({ type: 'senu:analytics', event }, 'https://senucabs.com');
      return;
    }
    const analytics = window as Window & {
      gtag?: (command: 'event', name: string, params: Record<string, string>) => void;
    };
    analytics.gtag?.('event', event, {
      send_to: 'G-XLFGPBK4XF',
      form_name: 'ride_request',
    });
  } catch {
    // Analytics must never interrupt a booking.
  }
}

export function useHeroBooking() {
  const { user } = useUser();
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^(?:\+94|0)?[0-9]{9,10}$/;

  const [formData, setFormData] = useState({
    vehicleType: '', vehicleName: '', tripType: 'Drop', pickupLocation: '',
    dropoffLocation: '', dateTime: '', numberOfDays: '' as any,
    name: '', telephone: '', additionalPhones: [] as string[], email: '',
    remark: '', maxPersons: 0, maxBags: 0, additionalHours: 0,
    destinations: [] as { id: string; address: string }[],
  });

  const { isLoaded } = useJsApiLoader({ id: 'google-map-script', googleMapsApiKey: GOOGLE_MAPS_API_KEY, libraries: LIBRARIES });
  const [routeResponse, setRouteResponse] = useState<google.maps.DirectionsResult | null>(null);

  useEffect(() => {
    if (user) setFormData(prev => ({ ...prev, name: user.name, telephone: user.phone || '', email: user.email }));
  }, [user]);

  const [minDateTime, setMinDateTime] = useState("");
  useEffect(() => {
    const minDate = new Date(new Date().getTime() + (2 * 60 * 60 * 1000) - (new Date().getTimezoneOffset() * 60000));
    setMinDateTime(minDate.toISOString().slice(0, 16));
  }, []);

  const [openPromoDialog, setOpenPromoDialog] = useState(false);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [hasPromoOption, setHasPromoOption] = useState<boolean | null>(null);
  const [isPromoLoading, setIsPromoLoading] = useState(false);
  const [isOfferClaimed, setIsOfferClaimed] = useState(false);

  useEffect(() => {
    const updateClaimed = () => {
      setIsOfferClaimed(typeof window !== 'undefined' && sessionStorage.getItem('promo_claimed') === 'true');
    };
    updateClaimed();
    window.addEventListener('promo-updated', updateClaimed);
    return () => window.removeEventListener('promo-updated', updateClaimed);
  }, []);

  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [additionalPhoneErrors, setAdditionalPhoneErrors] = useState<string[]>([]);

  const [requestSent, setRequestSent] = useState(false);
  const [showRemark, setShowRemark] = useState(false);
  const [openAuthModal, setOpenAuthModal] = useState(false);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [openRouteViewer, setOpenRouteViewer] = useState(false);
  const [openNearbyViewer, setOpenNearbyViewer] = useState(false);
  const [openPolicyDialog, setOpenPolicyDialog] = useState(false);
  const [submittedBookingData, setSubmittedBookingData] = useState<any>(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [openDateTimePicker, setOpenDateTimePicker] = useState(false);
  const [pickerStep, setPickerStep] = useState(0);
  const [tempDate, setTempDate] = useState("");
  const [tempTime, setTempTime] = useState("");
  const [tempHour, setTempHour] = useState("12");
  const [tempMin, setTempMin] = useState("00");
  const [tempAmPm, setTempAmPm] = useState("AM");
  const [openDayPicker, setOpenDayPicker] = useState(false);
  const [tempDays, setTempDays] = useState(1);
  const [pickupCoords, setPickupCoords] = useState<LatLon | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<LatLon | null>(null);
  const [stopCoords, setStopCoords] = useState<{ [key: string]: LatLon | null }>({});
  const [routeDistance, setRouteDistance] = useState<number | null>(null);
  const [routeDuration, setRouteDuration] = useState<number | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [showDropHireSuggestion, setShowDropHireSuggestion] = useState(false);
  const [acknowledgedDropHireSuggestion, setAcknowledgedDropHireSuggestion] = useState(false);
  const [bookingRefNo, setBookingRefNo] = useState('');
  const [showCallPopup, setShowCallPopup] = useState(false);
  const [rateCards, setRateCards] = useState<RateCard[]>([]);
  const [adjustments, setAdjustments] = useState<RateAdjustment[]>([]);
  const [openVehicleDialog, setOpenVehicleDialog] = useState(false);
  const [openTripTypeDialog, setOpenTripTypeDialog] = useState(false);
  const [openPersonalDialog, setOpenPersonalDialog] = useState(false);
  const bookingStep = useRef<'idle' | 'started' | 'submitted'>('idle');
  useEffect(() => {
    if (!openPersonalDialog) {
      if (!requestSent) bookingStep.current = 'idle';
    } else if (!requestSent && bookingStep.current === 'idle') {
      bookingStep.current = 'started';
      trackBookingStep('booking_started');
    }
  }, [openPersonalDialog, requestSent]);
  const [showExtraPrices, setShowExtraPrices] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error' | 'warning' | 'info'>('success');
  const [openPhotosDialog, setOpenPhotosDialog] = useState(false);
  const [photosVehicle, setPhotosVehicle] = useState('');
  const [nightSurchargeEnabled, setNightSurchargeEnabled] = useState(true);
  const [nightSurchargeCar, setNightSurchargeCar] = useState(500);
  const [nightSurchargeVan, setNightSurchargeVan] = useState(1000);
  const [blockedProvinces, setBlockedProvinces] = useState<string[]>([]);
  const [provinceAdjustments, setProvinceAdjustments] = useState<Record<string, number>>({});
  const [pickupProvince, setPickupProvince] = useState<string>('');
  const [showProvinceBlockDialog, setShowProvinceBlockDialog] = useState(false);
  const [blockedProvinceName, setBlockedProvinceName] = useState('');
  const [summaryDownloaded, setSummaryDownloaded] = useState(false);
  const [showBackConfirm, setShowBackConfirm] = useState(false);
  const [nsRules, setNsRules] = useState<any[]>([]);
  const [classifiedAreas, setClassifiedAreas] = useState<any[]>([]);

  useEffect(() => {
    const fetchRateData = async () => {
      try {
        const [rcRes, adjRes, setRes, nsRes] = await Promise.all([
          fetch(`${API_ENDPOINTS.RATE_CARDS}?status=Approved`),
          fetch(`${API_ENDPOINTS.RATE_CARDS}/adjust`),
          fetch(`${API_ENDPOINTS.RATE_CARDS}/settings`),
          fetch(`${API_ENDPOINTS.RATE_CARDS}/night-surcharge`)
        ]);
        if (rcRes.ok) setRateCards(await rcRes.json());
        if (adjRes.ok) setAdjustments(await adjRes.json());
        if (nsRes.ok) {
          const rules = await nsRes.json();
          console.log('[DEBUG-NS] Fetched rules:', rules);
          setNsRules(rules);
        } else {
          console.error('[DEBUG-NS] Failed to fetch rules:', nsRes.status);
        }
        if (setRes.ok) {
          const settings = await setRes.json();
          if (settings.nightSurchargeEnabled !== undefined) {
            setNightSurchargeEnabled(settings.nightSurchargeEnabled);
          }
          if (settings.nightSurchargeCar !== undefined) {
            setNightSurchargeCar(settings.nightSurchargeCar);
          }
          if (settings.nightSurchargeVan !== undefined) {
            setNightSurchargeVan(settings.nightSurchargeVan);
          }
          if (settings.blockedProvinces !== undefined) {
            setBlockedProvinces(settings.blockedProvinces);
          }
          if (settings.provinceAdjustments !== undefined) {
            setProvinceAdjustments(settings.provinceAdjustments);
          }
          if (settings.classifiedAreas !== undefined) {
            setClassifiedAreas(settings.classifiedAreas);
          }
        }
      } catch (error) { console.error('Error fetching rate data:', error); }
    };
    fetchRateData();
  }, []);

  const addDestination = useCallback(() => {
    const id = Math.random().toString(36).substr(2, 9);
    setFormData(p => ({ ...p, destinations: [...p.destinations, { id, address: '' }] }));
    setStopCoords(p => ({ ...p, [id]: null }));
  }, []);

  const removeDestination = useCallback((id: string) => {
    setFormData(p => ({ ...p, destinations: p.destinations.filter(d => d.id !== id) }));
    setStopCoords(p => { const n = { ...p }; delete n[id]; return n; });
  }, []);

  const updateDestination = useCallback((id: string, v: string) => {
    setFormData(p => ({ ...p, destinations: p.destinations.map(d => d.id === id ? { ...d, address: v } : d) }));
    setStopCoords(p => ({ ...p, [id]: null }));
  }, []);

  /* Route calculation */
  useEffect(() => {
    const hasRequiredStop = formData.tripType === 'Drop' || formData.destinations.some(d => d.address.trim() !== "");
    const allStopsHaveCoords = formData.destinations.every(d => d.address.trim() === "" || stopCoords[d.id]);

    if (!isLoaded || !pickupCoords || !dropoffCoords || !allStopsHaveCoords || !hasRequiredStop) {
      if (routeDistance !== null) { setRouteDistance(null); setRouteDuration(null); setRouteResponse(null); }
      return;
    }
    let cancelled = false;
    setRouteLoading(true);
    const timer = setTimeout(() => {
      const calculateRoute = async () => {
        const directionsService = new google.maps.DirectionsService();
        const origin = pickupCoords ? { lat: parseFloat(pickupCoords.lat), lng: parseFloat(pickupCoords.lon) } : formData.pickupLocation;
        const destination = dropoffCoords ? { lat: parseFloat(dropoffCoords.lat), lng: parseFloat(dropoffCoords.lon) } : formData.dropoffLocation;
        const validWaypoints = formData.destinations.map(d => {
          if (stopCoords[d.id]) return { location: { lat: parseFloat(stopCoords[d.id]!.lat), lng: parseFloat(stopCoords[d.id]!.lon) }, stopover: true };
          return d.address.trim() !== "" ? { location: d.address, stopover: true } : null;
        }).filter(wp => wp !== null) as google.maps.DirectionsWaypoint[];
        try {
          const result = await directionsService.route({
            origin,
            destination,
            waypoints: validWaypoints,
            travelMode: google.maps.TravelMode.DRIVING,
            provideRouteAlternatives: true
          });
          if (cancelled) return;
          if (result.routes && result.routes.length > 0) {
            console.log(`[DEBUG-ROUTE] Received ${result.routes.length} routes from Google`);

            // Pick route with minimum total distance
            const shortestRoute = result.routes.reduce((min, curr, idx) => {
              const minDistance = min.legs.reduce((acc, leg) => acc + (leg.distance?.value || 0), 0);
              const currDistance = curr.legs.reduce((acc, leg) => acc + (leg.distance?.value || 0), 0);
              console.log(`Route ${idx}: Distance = ${currDistance / 1000}km, Duration = ${curr.legs.reduce((acc, leg) => acc + (leg.duration?.value || 0), 0) / 60}min`);
              return currDistance < minDistance ? curr : min;
            });

            const finalDist = shortestRoute.legs.reduce((acc, leg) => acc + (leg.distance?.value || 0), 0);
            console.log(`Selected Shortest Route: ${finalDist / 1000}km`);

            setRouteDistance(finalDist);
            setRouteDuration(shortestRoute.legs.reduce((acc, leg) => acc + (leg.duration?.value || 0), 0));
            // We set the result's routes to just the shortest one so viewers use it
            setRouteResponse({ ...result, routes: [shortestRoute] });
          }
        } catch (err: any) {
          if (!cancelled) {
            setRouteDistance(null); setRouteDuration(null); setRouteResponse(null);
            const isExpected = err.code === 'NOT_FOUND' || err.code === 'ZERO_RESULTS' || (err.message && (err.message.includes('NOT_FOUND') || err.message.includes('ZERO_RESULTS')));
            if (!isExpected && err.code !== 'OVER_QUERY_LIMIT') console.error('[Route] Directions error:', err);
          }
        } finally { if (!cancelled) setRouteLoading(false); }
      };
      calculateRoute();
    }, 1000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [formData.pickupLocation, formData.dropoffLocation, formData.destinations, pickupCoords, dropoffCoords, stopCoords, isLoaded]);

  const routeCrossesMountain = useMemo(() => {
    if (!routeResponse || !classifiedAreas.length || typeof google === 'undefined' || !google.maps.geometry) return false;
    const mountainAreas = classifiedAreas.filter(a => a.type === 'Mountain');
    if (!mountainAreas.length) return false;

    const polygons = mountainAreas.map(a => new google.maps.Polygon({ paths: a.paths }));
    const path = routeResponse.routes[0].overview_path;

    // Sample points for performance
    const sampleSize = Math.max(1, Math.floor(path.length / 40));
    for (let i = 0; i < path.length; i += sampleSize) {
      const point = path[i];
      for (const poly of polygons) {
        if (google.maps.geometry.poly.containsLocation(point, poly)) return true;
      }
    }
    // Check end point if not caught
    if (path.length > 0) {
      const lastPoint = path[path.length - 1];
      for (const poly of polygons) {
        if (google.maps.geometry.poly.containsLocation(lastPoint, poly)) return true;
      }
    }
    return false;
  }, [routeResponse, classifiedAreas]);

  const determinedCategory = useMemo(() => {
    // Rule: Plains rates ONLY apply to Bus and Van
    const isVanOrBus = ['Van', 'Bus'].includes(formData.vehicleType);
    if (!isVanOrBus) return 'City & Mountain';

    if (formData.tripType === 'Drop') return 'City & Mountain';

    const distKm = routeDistance ? Math.ceil(routeDistance / 1000) : 0;
    const isMultiDay = Number(formData.numberOfDays) > 1;

    // Use Plains if (dist >= 200 OR multi-day) AND NOT crossing mountain
    if (distKm >= 200 || isMultiDay) {
      return routeCrossesMountain ? 'City & Mountain' : 'Plains';
    }

    return 'City & Mountain';
  }, [routeDistance, routeCrossesMountain, formData.vehicleType, formData.tripType, formData.numberOfDays]);

  const getVehicleFolderName = (modelName: string) => {
    const mapping: { [key: string]: string } = { 'Aqua': 'Toyota Aqua', 'Axio': 'Toyota Axio', 'KDH Flat Roof': 'KDH Flat Roof  9 Seats', 'Dual AC Van': 'Dual Ac 9 Seater', 'NON AC VAN': 'NON AC Van', 'AC 29 Seater': 'AC 29 Seater Bus', 'Non AC 29 Seater': 'Non AC 29 seater bus', 'AC 32 Seater': 'AC 32 Seater Bus', 'Non AC 32 Seater': 'Non AC 32 seater bus' };
    return mapping[modelName] || modelName;
  };

  const handleSnackbarClose = () => setSnackbarOpen(false);

  const handleChange = (field: string, value: string | any) => {
    if (field === 'dateTime' && value) {
      const selectedTime = new Date(value).getTime();
      const isToday = new Date(value).toDateString() === new Date().toDateString();
      const leadTimeHours = isToday ? 2.5 : 2;
      const minLeadTime = new Date().getTime() + (leadTimeHours * 60 * 60 * 1000);
      if (selectedTime < minLeadTime) {
        setSnackbarMessage(`Bookings must be made at least ${leadTimeHours} hours in advance.`); setSnackbarSeverity('warning'); setSnackbarOpen(true);
        const minDate = new Date(minLeadTime - (new Date().getTimezoneOffset() * 60000));
        value = minDate.toISOString().slice(0, 16);
      }
    }
    if (field === 'email') setEmailError(value?.trim() && !EMAIL_REGEX.test(value.trim()) ? 'Invalid email format' : '');
    if (field === 'telephone') setPhoneError(value && !PHONE_REGEX.test(value) ? 'Invalid phone format (e.g. 07XXXXXXXX)' : '');
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'pickupLocation' && prev.tripType === 'Return') updated.dropoffLocation = value;
      return updated;
    });
  };

  const applyPromoCode = async (codeStr: string) => {
    if (!codeStr.trim()) return;
    setIsPromoLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.PROMO_CODES);
      if (!res.ok) throw new Error('Failed to fetch promo codes');
      const codes: PromoCode[] = await res.json();
      const code = codes.find(c => c.code.toUpperCase() === codeStr.trim().toUpperCase());
      if (!code) { setSnackbarMessage('Invalid promo code.'); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
      if (code.status !== 'Active') { setSnackbarMessage('This promo code is no longer active.'); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
      
      const now = new Date();
      const pFrom = code.validFrom ? new Date(code.validFrom) : null; if (pFrom) pFrom.setHours(0, 0, 0, 0);
      const pTo = code.validTo ? new Date(code.validTo) : null; if (pTo) pTo.setHours(23, 59, 59, 999);
      if (pFrom && pFrom > now) { setSnackbarMessage('This promo code is not yet valid.'); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
      if (pTo && pTo < now) { setSnackbarMessage('This promo code has expired.'); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
      
      const appVehicles = code.applicableVehicle.toLowerCase().split(',').map(v => v.trim());
      const isApplicable = appVehicles.includes('all') || 
                           appVehicles.some(v => {
                               const modelPart = v.split('|')[0].trim().toLowerCase();
                               const formVehName = formData.vehicleName.toLowerCase().trim();
                               const formVehType = formData.vehicleType.toLowerCase().trim();
                               return v === formVehName || modelPart === formVehName || v === formVehType || modelPart === formVehType;
                           });
      setAppliedPromo(code); setOpenPromoDialog(false);
      if (codeStr.toLowerCase() === 'senu15') {
        sessionStorage.setItem('promo_claimed', 'true');
        window.dispatchEvent(new CustomEvent('promo-updated'));
      }
      const discText = code.discountType === 'Percentage' ? `${code.discountValue}%` : `LKR ${code.discountValue.toLocaleString()}`;
      const successMsg = isApplicable ? `Promo code applied! ${discText} discount added.` : `Promo code for ${code.applicableVehicle} applied! Note: Discount will count only when you select this vehicle.`;
      setSnackbarMessage(successMsg); setSnackbarSeverity('success'); setSnackbarOpen(true);
    } catch { setSnackbarMessage('Error validating promo code.'); setSnackbarSeverity('error'); setSnackbarOpen(true); }
    finally { setIsPromoLoading(false); }
  };

  const handlePromoSubmit = async () => {
    applyPromoCode(promoCodeInput);
  };

  useEffect(() => {
    const handleApplyPromo = () => {
      applyPromoCode('senu15');
    };
    window.addEventListener('apply-senu15', handleApplyPromo);
    return () => window.removeEventListener('apply-senu15', handleApplyPromo);
  }, [formData, rateCards]); // Add dependencies needed for applyPromoCode logic if any, but since it's a ref to state it might need careful handling.
  // Actually, applyPromoCode uses formData from closure. So dependencies should include it.

  const handleViewDirections = () => { if (!pickupCoords || !dropoffCoords || !routeDistance) return; setOpenRouteViewer(true); };
  const handleAddPhone = () => { if (formData.additionalPhones.length >= 1) return; setFormData(prev => ({ ...prev, additionalPhones: [...prev.additionalPhones, ''] })); };
  const handleRemovePhone = (i: number) => { setFormData(prev => ({ ...prev, additionalPhones: prev.additionalPhones.filter((_, idx) => idx !== i) })); setAdditionalPhoneErrors(prev => prev.filter((_, idx) => idx !== i)); };
  const updateAdditionalPhone = (i: number, value: string) => {
    setAdditionalPhoneErrors(prev => { const newErrors = [...prev]; newErrors[i] = value && !PHONE_REGEX.test(value) ? 'Invalid phone format' : ''; return newErrors; });
    setFormData(prev => { const newPhones = [...prev.additionalPhones]; newPhones[i] = value; return { ...prev, additionalPhones: newPhones }; });
  };

  const handleVehicleCardClick = (type: string) => { setSelectedCategory(type); setOpenVehicleDialog(true); };
  const handleVehicleSelect = (modelName: string) => {
    const categoryVehicles = sampleVehicles[selectedCategory as keyof typeof sampleVehicles];
    const selectedModel = categoryVehicles.models.find(m => m.name === modelName);
    setFormData(prev => ({ ...prev, vehicleType: selectedCategory, vehicleName: modelName, maxPersons: selectedModel?.maxPersons || 0, maxBags: selectedModel?.maxBags || 0 }));
    setOpenVehicleDialog(false);
  };

  const handleTripTypeSelect = (tripTypeName: string) => {
    if (tripTypeName === 'Return') {
      const currentPickup = formData.pickupLocation;
      const currentDropoff = formData.dropoffLocation;
      const currentDropoffCoords = dropoffCoords;
      const destId = Math.random().toString(36).substr(2, 9);
      setFormData(prev => ({
        ...prev,
        tripType: tripTypeName,
        dropoffLocation: currentPickup || prev.dropoffLocation,
        numberOfDays: prev.numberOfDays || '',
        destinations: (() => {
          if (currentDropoff && currentDropoff.trim() !== "" && currentDropoff !== currentPickup) {
            if (!prev.destinations[0] || prev.destinations[0].address !== currentDropoff) {
              setStopCoords(old => ({ ...old, [destId]: currentDropoffCoords }));
              return [{ id: destId, address: currentDropoff }, ...prev.destinations];
            }
            return prev.destinations;
          }
          if (prev.destinations.length === 0) {
            setStopCoords(old => ({ ...old, [destId]: null }));
            return [{ id: destId, address: '' }];
          }
          return prev.destinations;
        })()
      }));
      if (currentPickup) setDropoffCoords(pickupCoords);
    } else {
      if (formData.tripType === 'Return') {
        setFormData(prev => ({ ...prev, tripType: tripTypeName, dropoffLocation: '', numberOfDays: tripTypeName === 'Drop' ? 0 : (prev.numberOfDays || ''), destinations: [] }));
        setDropoffCoords(null); setStopCoords({});
      } else {
        setFormData(prev => ({ ...prev, tripType: tripTypeName, numberOfDays: tripTypeName === 'Drop' ? 0 : (prev.numberOfDays || '') }));
      }
    }
    setOpenTripTypeDialog(false);
  };

  const handleRequestBooking = () => {
    const missing = [];
    if (!formData.vehicleName) missing.push("Vehicle");
    if (!formData.dateTime) missing.push("Date & Time");
    if (formData.tripType !== 'Drop' && !formData.numberOfDays) missing.push("Number of Days");

    if (missing.length > 0) {
      setSnackbarMessage(`⚠️ Selection Required: Please select ${missing.join(", ")} before proceeding.`);
      setSnackbarSeverity('warning');
      setSnackbarOpen(true);
      return;
    }

    if (!formData.tripType || !formData.pickupLocation || !formData.dropoffLocation) {
      setSnackbarMessage('Please fill all required fields before proceeding.'); setSnackbarSeverity('warning'); setSnackbarOpen(true); return;
    }

    // Strict verification: Coordinates MUST be set (meaning a selection was made from suggestions/history/map)
    if (!pickupCoords) {
      setSnackbarMessage('Please select your pickup location from the suggestions or recent history list.'); 
      setSnackbarSeverity('warning'); setSnackbarOpen(true); return; 
    }
    if (formData.tripType !== 'Return' && !dropoffCoords) {
      setSnackbarMessage('Please select your drop-off location from the suggestions or recent history list.'); 
      setSnackbarSeverity('warning'); setSnackbarOpen(true); return; 
    }
    const unconfirmedStop = formData.destinations.find(d => d.address.trim() !== "" && !stopCoords[d.id]);
    if (unconfirmedStop) {
      setSnackbarMessage(`Please click and select the location for '${unconfirmedStop.address}' from the suggestion list.`);
      setSnackbarSeverity('warning'); setSnackbarOpen(true); return;
    }
    if (routeLoading) { setSnackbarMessage('Please wait while we calculate the route distance...'); setSnackbarSeverity('info'); setSnackbarOpen(true); return; }
    const selectedTime = new Date(formData.dateTime).getTime();
    const isToday = new Date(formData.dateTime).toDateString() === new Date().toDateString();
    const leadTimeHours = isToday ? 2.5 : 2;
    const minLeadTime = new Date().getTime() + (leadTimeHours * 60 * 60 * 1000);
    if (selectedTime < minLeadTime) { setSnackbarMessage(`Sorry, your selected time is too soon. Please select a time at least ${leadTimeHours} hours from now.`); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
    const distanceInKm = routeDistance ? (routeDistance / 1000) : 0;
    if (blockedProvinceName) {
      setShowProvinceBlockDialog(true);
      return;
    }
    const days = Number(formData.numberOfDays);
    if (days > 1 && distanceInKm > 0 && distanceInKm < 100 && !acknowledgedDropHireSuggestion) { setShowDropHireSuggestion(true); return; }
    setOpenPersonalDialog(true);
  };

  const handleClosePersonalDialog = () => {
    if (requestSent) {
      if (summaryDownloaded) {
        handleConfirmClose();
        return;
      }
      setShowCloseConfirm(true);
      return;
    }
    const hasEnteredInfo = formData.name?.trim() || formData.telephone?.trim() || formData.email?.trim() || formData.remark?.trim() || formData.additionalPhones.some(p => p.trim());
    if (hasEnteredInfo) setShowCloseConfirm(true); else setOpenPersonalDialog(false);
  };

  const handleConfirmBack = () => {
    setShowBackConfirm(false);
    // Remove our listeners before going back to avoid trigger
    window.removeEventListener("beforeunload", () => { });
    window.history.go(-2); // One for the pushState, one for the original back
  };

  const handleConfirmClose = () => {
    setShowCloseConfirm(false);
    setOpenPersonalDialog(false);
    if (requestSent) {
      setTimeout(() => {
        setRequestSent(false);
        setSubmittedBookingData(null);
        setBookingRefNo('');
        setSummaryDownloaded(false);
      }, 300);
    }
  };

  // Pricing calculations
  const distanceInKm = routeDistance ? Math.ceil(routeDistance / 1000) : 0;

  const matchedPackage = (() => {
    if (!formData.vehicleType || !formData.tripType) return null;
    const targetDays = Number(formData.numberOfDays) === 0 ? 1 : Number(formData.numberOfDays);
    const cleanFormVehName = formData.vehicleName.toLowerCase().replace(/\s+/g, '').trim();
    const cleanFormVehType = formData.vehicleType.toLowerCase().replace(/\s+/g, '').trim();
    const potentialCards = rateCards.filter(card => {
      const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanCardVehSimplified = simplify(card.vehicle);
      const cleanFormVehNameSimplified = simplify(formData.vehicleName);
      const cleanFormVehTypeSimplified = simplify(formData.vehicleType);

      const vehicleMatch = (() => {
        const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 0);
        const cardWords = words(card.vehicle);
        const formWords = words(formData.vehicleName);
        const typeWords = words(formData.vehicleType);

        if (cleanCardVehSimplified === cleanFormVehTypeSimplified) return true;
        if (cleanCardVehSimplified === cleanFormVehNameSimplified) return true;

        const cardHasNon = cleanCardVehSimplified.includes('non');
        const formHasNon = cleanFormVehNameSimplified.includes('non');
        if (cardHasNon !== formHasNon && (cleanCardVehSimplified.includes('ac') || cleanFormVehNameSimplified.includes('ac'))) return false;

        // Check if all form words are in card name or vice versa
        const allFormInCard = formWords.every(w => cardWords.includes(w));
        const allCardInForm = cardWords.every(w => formWords.includes(w));

        return allFormInCard || allCardInForm || cleanFormVehNameSimplified.includes(cleanCardVehSimplified) || cleanCardVehSimplified.includes(cleanFormVehNameSimplified);
      })();
      const cleanCardType = card.type.toLowerCase().trim();
      const cleanFormType = formData.tripType.toLowerCase().trim();
      const typeMatch = cleanCardType === cleanFormType || (cleanFormType === 'drop' && (cleanCardType === 'oneway' || cleanCardType === 'one way')) || (cleanFormType === 'return' && (cleanCardType === 'roundtrip' || cleanCardType === 'round trip' || cleanCardType === 'bothway'));

      const cardCatClean = card.category?.toLowerCase().trim() || 'city & mountain';
      const detCatClean = determinedCategory.toLowerCase().trim();
      const catMatch = cardCatClean === detCatClean;

      return vehicleMatch && typeMatch && Number(card.days) === targetDays && card.status === 'Approved' && catMatch;
    });
    if (potentialCards.length === 0) return null;
    const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 0);
    const specificMatches = potentialCards.filter(card => {
      const c = simplify(card.vehicle);
      const vNameSimplified = simplify(formData.vehicleName);
      if (c === vNameSimplified) return true;

      const cardHasNon = c.includes('non');
      const formHasNon = vNameSimplified.includes('non');
      if (cardHasNon !== formHasNon && (c.includes('ac') || vNameSimplified.includes('ac'))) return false;

      const cardWords = words(card.vehicle);
      const formWords = words(formData.vehicleName);
      const allFormInCard = formWords.every(w => cardWords.includes(w));
      const allCardInForm = cardWords.every(w => formWords.includes(w));

      return allFormInCard || allCardInForm || c.includes(vNameSimplified) || vNameSimplified.includes(c);
    });

    const finalPotential = specificMatches.length > 0 ? specificMatches : potentialCards;
    const sortedCards = finalPotential.sort((a, b) => a.km !== b.km ? a.km - b.km : a.hrs - b.hrs);
    const isBusDrop = formData.vehicleType === 'Bus' && formData.tripType === 'Drop';

    if (routeDistance !== null) {
      const possibleKms = sortedCards.filter(c => c.km <= distanceInKm).map(c => c.km);
      const maxKMBelow = possibleKms.length > 0 ? Math.max(...possibleKms) : null;
      const bestMatch = (maxKMBelow !== null && !isBusDrop) ? sortedCards.find(c => c.km === maxKMBelow) : (formData.vehicleType === 'Bus' ? (distanceInKm > 0 && distanceInKm < (sortedCards[0]?.km || 0) ? sortedCards[0] : null) : (distanceInKm === 0 ? null : sortedCards[0]));
      return bestMatch;
    }
    return (formData.vehicleType === 'Bus' ? (distanceInKm > 0 && distanceInKm < (sortedCards[0]?.km || 0) ? sortedCards[0] : null) : (distanceInKm === 0 ? null : sortedCards[0]));
  })();

  const minKmRequired = (() => {
    if (!formData.vehicleType || !formData.tripType || rateCards.length === 0) return 0;
    const targetDays = Number(formData.numberOfDays) === 0 ? 1 : Number(formData.numberOfDays);
    const cleanFormVehName = formData.vehicleName.toLowerCase().replace(/\s+/g, '').trim();
    const cleanFormVehType = formData.vehicleType.toLowerCase().replace(/\s+/g, '').trim();
    const potentialCards = rateCards.filter(card => {
      const cleanCardVeh = card.vehicle.toLowerCase().replace(/\s+/g, '').trim();
      const vehicleMatch = cleanCardVeh === cleanFormVehName || cleanCardVeh === cleanFormVehType || cleanFormVehName.includes(cleanCardVeh) || cleanCardVeh.includes(cleanFormVehName);
      const cleanCardType = card.type.toLowerCase().trim();
      const cleanFormType = formData.tripType.toLowerCase().trim();
      const typeMatch = cleanCardType === cleanFormType || (cleanFormType === 'drop' && (cleanCardType === 'oneway' || cleanCardType === 'one way')) || (cleanFormType === 'return' && (cleanCardType === 'roundtrip' || cleanCardType === 'round trip' || cleanCardType === 'bothway'));

      const cardCatClean = card.category?.toLowerCase().trim() || 'city & mountain';
      const detCatClean = determinedCategory.toLowerCase().trim();
      const catMatch = cardCatClean === detCatClean;

      return vehicleMatch && typeMatch && Number(card.days) === targetDays && card.status === 'Approved' && catMatch;
    });
    if (potentialCards.length === 0) return 0;
    const specificMatches = potentialCards.filter(card => { const c = card.vehicle.toLowerCase().replace(/\s+/g, '').trim(); return c === cleanFormVehName || c.includes(cleanFormVehName) || cleanFormVehName.includes(c); });
    const finalPotential = specificMatches.length > 0 ? specificMatches : potentialCards;
    return Math.min(...finalPotential.map(c => c.km));
  })();

  useEffect(() => {
    if (!pickupCoords || typeof google === 'undefined') return;

    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat: parseFloat(pickupCoords.lat), lng: parseFloat(pickupCoords.lon) } }, (results, status) => {
      if (status === 'OK' && results?.[0]) {
        const provinceComp = results[0].address_components.find(c =>
          c.types.includes('administrative_area_level_1')
        );
        if (provinceComp) {
          const provinceName = provinceComp.long_name.replace(' Province', '').trim();
          setPickupProvince(provinceName);
          if (blockedProvinces.includes(provinceName)) {
            setBlockedProvinceName(provinceName);
            setShowProvinceBlockDialog(true);
            setFormData(prev => ({ ...prev, pickupLocation: '' }));
            setPickupCoords(null);
          } else {
            setBlockedProvinceName('');
            setShowProvinceBlockDialog(false);
          }
        }
      }
    });
  }, [pickupCoords, blockedProvinces, isLoaded]);

  const calculateNightSurchargeAmount = useCallback((dateTime: string, vType: string, vName: string, distance: number, tripType: string) => {
    if (!nightSurchargeEnabled || !dateTime || !vType) return 0;

    const date = new Date(dateTime);
    const hour = date.getHours();
    const min = date.getMinutes();
    const currentTimeInMin = (hour * 60) + min;

    const parseTimeToMin = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return (h * 60) + (m || 0);
    };

    const cleanVType = vType.toLowerCase().trim();
    const cleanVName = vName ? vName.toLowerCase().replace(/\s+/g, '').trim() : '';
    const cleanTripType = tripType.toLowerCase().trim();

    // Filter rules that match vehicle and trip type
    const applicableRules = nsRules.filter(rule => {
      if (rule.status === 'Inactive') return false;
      const ruleVeh = rule.vehicle.toLowerCase().replace(/\s+/g, '').trim();
      const ruleVehSplit = ruleVeh.split(',').map((v: string) => v.trim());
      const vehMatch = ruleVeh === 'all' ||
        ruleVehSplit.some((v: string) => {
          const modelPart = v.split('|')[0].trim();
          if (v === cleanVName || modelPart === cleanVName || v === cleanVType || modelPart === cleanVType) return true;
          const genericTypes = ['car', 'van', 'bus', 'suv', 'cars', 'vans', 'buses', 'suvs'];
          return genericTypes.includes(v) && (v === cleanVType || v.includes(cleanVType) || cleanVType.includes(v));
        });

      const ruleType = rule.type.toLowerCase().trim();
      const typeMatch = ruleType === 'all' || ruleType === cleanTripType;

      const kmMatch = distance >= rule.minKm && distance <= rule.maxKm;

      // Time match (handling overnight windows like 22:00 to 04:00)
      const startMin = parseTimeToMin(rule.startTime);
      const endMin = parseTimeToMin(rule.endTime);
      let timeMatch = false;

      if (startMin <= endMin) {
        timeMatch = currentTimeInMin >= startMin && currentTimeInMin <= endMin;
      } else {
        // Overnight window (e.g., 22:00 to 02:00)
        timeMatch = currentTimeInMin >= startMin || currentTimeInMin <= endMin;
      }

      return vehMatch && typeMatch && kmMatch && timeMatch;
    });

    console.log('[DEBUG-NS] Rules evaluation:', {
      vType, vName, distance, tripType, currentTime: `${hour}:${min}`,
      matchedRulesCount: applicableRules.length,
      rules: applicableRules
    });

    if (applicableRules.length === 0) {
      // Fallback to global defaults if enabled and within standard night window (12AM - 4AM)
      if (nightSurchargeEnabled && ((hour >= 0 && hour < 4))) {
        if (cleanVType === 'car' || cleanVType === 'cars') return nightSurchargeCar;
        if (cleanVType === 'van' || cleanVType === 'vans') return nightSurchargeVan;
        if (cleanVType === 'suv' || cleanVType === 'suvs') return nightSurchargeCar; // Default SUV to car rate or same
      }
      return 0;

    }

    // Pick the most specific or highest amount
    // Specificity: Name > Type > All
    const sorted = applicableRules.sort((a, b) => {
      const aVeh = a.vehicle.toLowerCase().trim();
      const bVeh = b.vehicle.toLowerCase().trim();
      const aScore = aVeh === cleanVName ? 100 : aVeh === cleanVType ? 50 : 0;
      const bScore = bVeh === cleanVName ? 100 : bVeh === cleanVType ? 50 : 0;
      if (aScore !== bScore) return bScore - aScore;
      return b.amount - a.amount; // Tie-break with higher amount
    });

    return sorted[0].amount;
  }, [nightSurchargeEnabled, nsRules, nightSurchargeCar, nightSurchargeVan]);

  const activeAdjustment = (() => {
    if (!formData.vehicleType || adjustments.length === 0) return null;
    const cleanFormVehName = formData.vehicleName.toLowerCase().replace(/\s+/g, '').trim();
    const cleanFormVehType = formData.vehicleType.toLowerCase().trim();
    const cleanFormType = formData.tripType.toLowerCase().trim();
    const matches = adjustments.filter(adj => {
      const cleanAdjVeh = adj.vehicle.toLowerCase().replace(/\s+/g, '').trim();
      const adjVehicles = cleanAdjVeh.split(',').map(v => v.trim());

      const vehicleMatch = cleanAdjVeh === 'all' ||
        adjVehicles.some((adjV: string) => {
          // Normalize adjV by taking the part before the pipe | if it exists (e.g., "ALTO | 3 Seater" -> "alto")
          const modelPart = adjV.split('|')[0].trim();
          
          // 1. Exact match with vehicle name, type or the model part before |
          if (adjV === cleanFormVehName || 
              modelPart === cleanFormVehName || 
              adjV === cleanFormVehType || 
              modelPart === cleanFormVehType) return true;

          // 2. Type-based match - strictly for generic categories
          const genericTypes = ['car', 'van', 'bus', 'suv', 'cars', 'vans', 'buses', 'suvs'];
          if (genericTypes.includes(adjV) && (adjV === cleanFormVehType || adjV.includes(cleanFormVehType) || cleanFormVehType.includes(adjV))) return true;

          return false;
        });

      const cleanAdjType = adj.type.toLowerCase().trim();
      const typeMatch = cleanAdjType === 'all' || cleanAdjType === cleanFormType;

      const categoryMatch = !adj.category || adj.category === 'All' || adj.category.toLowerCase().trim() === determinedCategory.toLowerCase().trim();
      const targetDays = Number(formData.numberOfDays) === 0 ? 1 : Number(formData.numberOfDays);
      const daysMatch = !adj.days || adj.days === 'All' || adj.days === targetDays.toString();
      const hrsMatch = !adj.hrs || adj.hrs === 'All' || (matchedPackage && adj.hrs === matchedPackage.hrs.toString());

      const kmMatch = distanceInKm >= (adj.minKm || 0) && distanceInKm <= (adj.maxKm || 99999);
      const tripDate = formData.dateTime ? new Date(formData.dateTime) : new Date();
      const vFrom = adj.validFrom ? new Date(adj.validFrom) : null; if (vFrom) vFrom.setHours(0, 0, 0, 0);
      const vTo = adj.validTo ? new Date(adj.validTo) : null; if (vTo) vTo.setHours(23, 59, 59, 999);
      return vehicleMatch && typeMatch && categoryMatch && daysMatch && hrsMatch && kmMatch && (!vFrom || tripDate >= vFrom) && (!vTo || tripDate <= vTo);
    });
    if (matches.length === 0) return null;
    return matches.sort((a, b) => {
      const getScore = (adj: RateAdjustment) => {
        let score = 0;
        const cleanAdjVeh = adj.vehicle.toLowerCase().replace(/\s+/g, '').trim();
        const adjVehicles = cleanAdjVeh.split(',').map(v => v.trim());

        const isSpecificMatch = adjVehicles.some(adjV => {
          const modelPart = adjV.split('|')[0].trim();
          return adjV === cleanFormVehName || modelPart === cleanFormVehName;
        });
        const isTypeMatch = adjVehicles.some(adjV => {
          const modelPart = adjV.split('|')[0].trim();
          if (adjV === cleanFormVehType || modelPart === cleanFormVehType) return true;
          const genericTypes = ['car', 'van', 'bus', 'suv', 'cars', 'vans', 'buses', 'suvs'];
          return genericTypes.includes(adjV) && (adjV === cleanFormVehType || adjV.includes(cleanFormVehType) || cleanFormVehType.includes(adjV));
        });

        // Primary specificity: Vehicle name/type
        if (isSpecificMatch) score += 500;
        else if (isTypeMatch) score += 300;
        else if (cleanAdjVeh !== 'all') score += 100;

        // Secondary specificity: Discrete filters
        if (adj.category && adj.category !== 'All') score += 50;
        if (adj.days && adj.days !== 'All') score += 50;
        if (adj.hrs && adj.hrs !== 'All') score += 50;
        if (adj.type && adj.type.toLowerCase() !== 'all') score += 40;

        // Range specificity
        if (adj.minKm! > 0 || adj.maxKm! < 99999) score += 20;

        return score;
      };
      const scoreA = getScore(a);
      const scoreB = getScore(b);
      if (scoreA !== scoreB) return scoreB - scoreA;
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(); // Latest first
    })[0];
  })();

  const seasonalMultiplier = 1 + ((activeAdjustment?.percentage ?? 0) / 100);
  const provinceMultiplier = 1 + ((provinceAdjustments[pickupProvince] || 0) / 100);
  const adjustmentMultiplier = seasonalMultiplier * provinceMultiplier;

  const basePriceBeforeAdjustment = (() => {
    if (!matchedPackage) return 0;
    let price = matchedPackage.rateAmount;
    if (distanceInKm > matchedPackage.km) price += Math.ceil(distanceInKm - matchedPackage.km) * matchedPackage.extraKMRate;
    if (formData.additionalHours > 0) price += formData.additionalHours * (matchedPackage.extraHrRate1 || 0);
    return price;
  })();

  const extraKmDetail = (() => {
    if (!matchedPackage || distanceInKm <= matchedPackage.km) return null;
    const extraKm = Math.ceil(distanceInKm - matchedPackage.km);
    return { km: extraKm, cost: extraKm * matchedPackage.extraKMRate };
  })();

  const seasonalAdjustmentAmount = activeAdjustment?.adjustmentType === 'fixed' ? (activeAdjustment.fixedAmount || 0) : Math.round(basePriceBeforeAdjustment * (seasonalMultiplier - 1));
  const provinceAdjustmentAmount = Math.round(basePriceBeforeAdjustment * seasonalMultiplier * (provinceMultiplier - 1));
  const rawTotalPrice = basePriceBeforeAdjustment + seasonalAdjustmentAmount + provinceAdjustmentAmount;

  const discountAmount = (() => {
    if (!appliedPromo) return 0;
    const appVehicles = appliedPromo.applicableVehicle.toLowerCase().split(',').map((v: string) => v.trim());
    const isApplicable = appVehicles.includes('all') || appVehicles.includes(formData.vehicleName.toLowerCase().trim()) || appVehicles.includes(formData.vehicleType.toLowerCase().trim());
    if (!isApplicable) return 0;
    return appliedPromo.discountType === 'Percentage' ? Math.round(rawTotalPrice * (appliedPromo.discountValue / 100)) : appliedPromo.discountValue;
  })();

  const nightSurcharge = calculateNightSurchargeAmount(formData.dateTime, formData.vehicleType, formData.vehicleName, distanceInKm, formData.tripType);

  const totalPrice = basePriceBeforeAdjustment === 0 ? 0 : Math.max(0, rawTotalPrice - discountAmount) + nightSurcharge;
  const estimateReported = useRef({ priced: false, request: false });
  useEffect(() => {
    if (!routeDistance || !formData.vehicleName) {
      estimateReported.current = { priced: false, request: false };
      return;
    }
    if (routeLoading || requestSent || !formData.dateTime ||
        (formData.tripType === 'Return' && !(Number(formData.numberOfDays) > 0))) return;
    const priced = formData.vehicleType !== 'SUV' && Number.isFinite(totalPrice) && totalPrice > 0;
    const key = priced ? 'priced' : 'request';
    if (estimateReported.current[key]) return;
    const timer = window.setTimeout(() => {
      estimateReported.current[key] = true;
      trackBookingStep(priced ? 'fare_estimate' : 'price_on_request');
    }, priced ? 350 : 2200);
    return () => window.clearTimeout(timer);
  }, [routeDistance, formData.vehicleName, formData.vehicleType, formData.dateTime, formData.tripType, formData.numberOfDays, routeLoading, requestSent, totalPrice]);

  const getPriceForVehicle = useCallback((vName: string, vType: string) => {
    if (!vType) return 0;
    const curDistKm = routeDistance ? Math.ceil(routeDistance / 1000) : 0;
    const cleanVName = vName ? vName.toLowerCase().replace(/\s+/g, '').trim() : '';
    const cleanVType = vType.toLowerCase().trim();
    const cleanFormType = formData.tripType.toLowerCase().trim();
    const targetDays = Number(formData.numberOfDays) === 0 ? 1 : Number(formData.numberOfDays);

    const isBusDrop = vType === 'Bus' && formData.tripType === 'Drop';

    const localDeterminedCategory = (() => {
      // Rule: Plains rates ONLY apply to Bus and Van
      if (!['Van', 'Bus'].includes(vType)) return 'City & Mountain';
      if (formData.tripType === 'Drop') return 'City & Mountain';

      const isMultiDay = Number(formData.numberOfDays) > 1;

      // Use Plains if (dist >= 200 OR multi-day) AND NOT crossing mountain
      if (curDistKm >= 200 || isMultiDay) {
        return routeCrossesMountain ? 'City & Mountain' : 'Plains';
      }
      return 'City & Mountain';
    })();

    // 1. Find Matched Package (Mirroring main logic)
    const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const potentialCards = rateCards.filter(card => {
      const cleanCardVeh = simplify(card.vehicle);
      const cleanVNameSimplified = simplify(vName);
      const cleanVTypeSimplified = simplify(vType);

      const vehicleMatch = (() => {
        const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 0);
        const cardWords = words(card.vehicle);
        const vNameWords = words(vName);
        const vTypeWords = words(vType);

        if (cleanCardVeh === cleanVNameSimplified || cleanCardVeh === cleanVTypeSimplified) return true;

        const cardHasNon = cleanCardVeh.includes('non');
        const formHasNon = cleanVNameSimplified.includes('non');
        if (cardHasNon !== formHasNon && (cleanCardVeh.includes('ac') || cleanVNameSimplified.includes('ac'))) return false;

        const allVNameInCard = vNameWords.every(w => cardWords.includes(w));
        const allCardInVName = cardWords.every(w => vNameWords.includes(w));

        return allVNameInCard || allCardInVName || cleanVNameSimplified.includes(cleanCardVeh) || cleanCardVeh.includes(cleanVNameSimplified);
      })();

      const cleanCardType = card.type.toLowerCase().trim();
      const typeMatch = cleanCardType === cleanFormType || (cleanFormType === 'drop' && (cleanCardType === 'oneway' || cleanCardType === 'one way')) || (cleanFormType === 'return' && (cleanCardType === 'roundtrip' || cleanCardType === 'round trip' || cleanCardType === 'bothway'));

      const cardCatClean = card.category?.toLowerCase().trim() || 'city & mountain';
      const detCatClean = localDeterminedCategory.toLowerCase().trim();
      const catMatch = cardCatClean === detCatClean;

      return vehicleMatch && typeMatch && Number(card.days) === targetDays && card.status === 'Approved' && catMatch;
    });

    let matchedPkg = null;
    if (potentialCards.length > 0) {
      const simplify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 0);
      const specificMatches = potentialCards.filter(card => {
        const c = simplify(card.vehicle);
        const vNameSimplified = simplify(vName);
        if (c === vNameSimplified) return true;

        const cardHasNon = c.includes('non');
        const formHasNon = vNameSimplified.includes('non');
        if (cardHasNon !== formHasNon && (c.includes('ac') || vNameSimplified.includes('ac'))) return false;

        const cardWords = words(card.vehicle);
        const vNameWords = words(vName);
        const allVNameInCard = vNameWords.every(w => cardWords.includes(w));
        const allCardInVName = cardWords.every(w => vNameWords.includes(w));

        return allVNameInCard || allCardInVName || c.includes(vNameSimplified) || vNameSimplified.includes(c);
      });
      const finalPotential = specificMatches.length > 0 ? specificMatches : potentialCards;
      const sortedCards = finalPotential.sort((a, b) => a.km !== b.km ? a.km - b.km : a.hrs - b.hrs);
      if (routeDistance !== null) {
        const possibleKms = sortedCards.filter(c => c.km <= distanceInKm).map(c => c.km);
        const maxKMBelow = possibleKms.length > 0 ? Math.max(...possibleKms) : null;
        matchedPkg = (maxKMBelow !== null && !isBusDrop) ? sortedCards.find(c => c.km === maxKMBelow) : (vType === 'Bus' ? (distanceInKm > 0 && distanceInKm < (sortedCards[0]?.km || 0) ? sortedCards[0] : null) : (distanceInKm === 0 ? null : sortedCards[0]));
      } else {
        matchedPkg = (vType === 'Bus' ? (distanceInKm > 0 && distanceInKm < (sortedCards[0]?.km || 0) ? sortedCards[0] : null) : (distanceInKm === 0 ? null : sortedCards[0]));
      }
    }

    // 2. Base Price before adjustments
    const ratePerKm = vType === 'Car' ? 110 : vType === 'Van' ? 160 : vType === 'Bus' ? 450 : vType === 'SUV' ? 250 : 0;
    const basePricePerDay = vType === 'Car' ? 15000 : vType === 'Van' ? 18000 : vType === 'Bus' ? 35000 : vType === 'SUV' ? 25000 : 0;

    let basePrice = 0;
    if (!matchedPkg) {
      return 0;
    } else {
      basePrice = matchedPkg.rateAmount;
      if (distanceInKm > matchedPkg.km) basePrice += Math.ceil(distanceInKm - matchedPkg.km) * matchedPkg.extraKMRate;
      if (formData.additionalHours > 0) basePrice += formData.additionalHours * (matchedPkg.extraHrRate1 || 0);
    }

    // 3. Seasonal Adjustment Multiplier
    const adj = adjustments.filter((a: any) => {
      const cleanAdjVeh = a.vehicle.toLowerCase().replace(/\s+/g, '').trim();
      const adjVehicles = cleanAdjVeh.split(',').map((v: string) => v.trim());

      const vehicleMatch = cleanAdjVeh === 'all' ||
        adjVehicles.some((adjV: string) => {
          const modelPart = adjV.split('|')[0].trim();
          if (adjV === cleanVName || modelPart === cleanVName || adjV === cleanVType || modelPart === cleanVType) return true;

          const genericTypes = ['car', 'van', 'bus', 'suv', 'cars', 'vans', 'buses', 'suvs'];
          if (genericTypes.includes(adjV) && (adjV === cleanVType || adjV.includes(cleanVType) || cleanVType.includes(adjV))) return true;

          return false;
        });

      const cleanAdjType = a.type.toLowerCase().trim();
      const typeMatch = cleanAdjType === 'all' || cleanAdjType === cleanFormType;

      const categoryMatch = !a.category || a.category === 'All' || a.category.toLowerCase().trim() === localDeterminedCategory.toLowerCase().trim();
      const daysMatch = !a.days || a.days === 'All' || a.days === targetDays.toString();
      const hrsMatch = !a.hrs || a.hrs === 'All' || (matchedPkg && a.hrs === matchedPkg.hrs.toString());

      const kmMatch = distanceInKm >= (a.minKm || 0) && distanceInKm <= (a.maxKm || 99999);
      const tripDate = formData.dateTime ? new Date(formData.dateTime) : new Date();
      const vFrom = a.validFrom ? new Date(a.validFrom) : null; if (vFrom) vFrom.setHours(0, 0, 0, 0);
      const vTo = a.validTo ? new Date(a.validTo) : null; if (vTo) vTo.setHours(23, 59, 59, 999);
      return vehicleMatch && typeMatch && categoryMatch && daysMatch && hrsMatch && kmMatch && (!vFrom || tripDate >= vFrom) && (!vTo || tripDate <= vTo);
    }).sort((a, b) => {
      const getScore = (adj: RateAdjustment) => {
        let score = 0;
        const cleanAdjVeh = adj.vehicle.toLowerCase().replace(/\s+/g, '').trim();
        const adjVehicles = cleanAdjVeh.split(',').map(v => v.trim());

        const isSpecificMatch = adjVehicles.some(adjV => {
          const modelPart = adjV.split('|')[0].trim();
          return adjV === cleanVName || modelPart === cleanVName;
        });
        const isTypeMatch = adjVehicles.some(adjV => {
          const modelPart = adjV.split('|')[0].trim();
          if (adjV === cleanVType || modelPart === cleanVType) return true;
          const genericTypes = ['car', 'van', 'bus', 'suv', 'cars', 'vans', 'buses', 'suvs'];
          return genericTypes.includes(adjV) && (adjV === cleanVType || adjV.includes(cleanVType) || cleanVType.includes(adjV));
        });

        // Primary specificity: Vehicle name/type
        if (isSpecificMatch) score += 500;
        else if (isTypeMatch) score += 300;
        else if (cleanAdjVeh !== 'all') score += 100;

        // Secondary specificity: Discrete filters
        if (adj.category && adj.category !== 'All') score += 50;
        if (adj.days && adj.days !== 'All') score += 50;
        if (adj.hrs && adj.hrs !== 'All') score += 50;
        if (adj.type && adj.type.toLowerCase() !== 'all') score += 40;

        // Range specificity
        if (adj.minKm! > 0 || adj.maxKm! < 99999) score += 20;

        return score;
      };
      const scoreA = getScore(a);
      const scoreB = getScore(b);
      if (scoreA !== scoreB) return scoreB - scoreA;
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(); // Latest first
    })[0];

    const sMultiplier = adj?.adjustmentType === 'fixed' ? 1 : (1 + ((adj?.percentage ?? 0) / 100));
    const provMultiplier = 1 + ((provinceAdjustments[pickupProvince] || 0) / 100);
    const adjMultiplier = sMultiplier * provMultiplier;

    let rawTotal = Math.round(basePrice * adjMultiplier);
    if (adj?.adjustmentType === 'fixed') {
      rawTotal += (adj.fixedAmount || 0);
    }

    // 4. Promo Discount
    let discAmount = 0;
    if (appliedPromo) {
      const appVehicles = appliedPromo.applicableVehicle.toLowerCase().split(',').map((v: string) => v.trim());
      const isApplicable = appVehicles.includes('all') || appVehicles.includes(vName.toLowerCase().trim()) || appVehicles.includes(vType.toLowerCase().trim());
      if (isApplicable) {
        discAmount = appliedPromo.discountType === 'Percentage' ? Math.round(rawTotal * (appliedPromo.discountValue / 100)) : appliedPromo.discountValue;
      }
    }

    const nightSur = calculateNightSurchargeAmount(formData.dateTime, vType, vName, distanceInKm, formData.tripType);

    return Math.max(0, rawTotal - discAmount) + nightSur;
  }, [formData.tripType, formData.dateTime, formData.numberOfDays, formData.additionalHours, rateCards, adjustments, provinceAdjustments, pickupProvince, distanceInKm, routeDistance, nightSurchargeEnabled, nightSurchargeCar, nightSurchargeVan, nsRules, appliedPromo, calculateNightSurchargeAmount]);


  const vehiclePricesMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (!rateCards.length) return map;
    Object.entries(sampleVehicles).forEach(([catName, cat]) => {
      cat.models.forEach(m => {
        map[m.name] = getPriceForVehicle(m.name, catName);
      });
    });
    return map;
  }, [getPriceForVehicle, rateCards.length]);

  const getMinPriceForCategory = (catName: string) => {
    const prices = sampleVehicles[catName as keyof typeof sampleVehicles]?.models.map(m => vehiclePricesMap[m.name]).filter(p => p > 0) || [];
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  const vehicleDiscountsMap = useMemo(() => {
    const map: Record<string, string | null> = {};
    if (!appliedPromo) return map;
    const cleanApp = appliedPromo.applicableVehicle.toLowerCase().trim();
    Object.entries(sampleVehicles).forEach(([catName, cat]) => {
      cat.models.forEach(m => {
        const appVehs = cleanApp.split(',').map(v => v.trim());
        const isApp = appVehs.includes('all') || appVehs.includes(m.name.toLowerCase().trim()) || appVehs.includes(catName.toLowerCase().trim());
        if (isApp) {
          map[m.name] = appliedPromo.discountType === 'Percentage' ? `-${appliedPromo.discountValue}%` : `-LKR ${appliedPromo.discountValue.toLocaleString()}`;
        } else {
          map[m.name] = null;
        }
      });
    });
    return map;
  }, [appliedPromo]);

  const downloadTripSummary = () => {
    const doc = new jsPDF();
    const primaryColor: [number, number, number] = [13, 148, 136]; // Teal
    const secondaryColor: [number, number, number] = [6, 78, 59]; // Dark Green
    const accentColor: [number, number, number] = [16, 185, 129]; // Acccent Green

    const data = submittedBookingData || { formData, totalPrice, rawTotalPrice, appliedPromo, matchedPackage, nightSurcharge, bookingRefNo, discount: discountAmount, routeDuration };
    const matchedPkg = data.matchedPackage || matchedPackage;

    // --- Modern Header ---
    // Background bar at the very top
    doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.rect(0, 0, 210, 4, 'F');

    // Add Logo
    try {
      doc.addImage("/logo.png", "PNG", 14, 10, 35, 25);
    } catch (e) {
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("SENU TOURS", 14, 25);
    }

    // Company Info (Top Right)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text("SENU TOURS", 196, 15, { align: 'right' });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text("167/2/C, Hokandara North, Hokandara.", 196, 20, { align: 'right' });
    doc.text("Hotline: 0702787787", 196, 24, { align: 'right' });
    doc.text("Web: senutours.lk", 196, 28, { align: 'right' });

    // Document Title
    doc.setFillColor(248, 250, 252); // Very light gray bg for title
    doc.rect(0, 40, 210, 15, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("TRIP ESTIMATE", 105, 50, { align: 'center' });

    let currentY = 65;

    const currentRouteDuration = data.routeDuration !== undefined ? data.routeDuration : routeDuration;
    const currentRouteDistance = data.routeDistance !== undefined ? data.routeDistance : routeDistance;
    const currentDistanceInKm = currentRouteDistance ? (currentRouteDistance / 1000) : 0;
    const totalDistanceKm = Math.ceil(currentDistanceInKm);

    const formatDuration = (sec: number | null) => {
      if (sec === null || sec === undefined) return 'N/A';
      if (sec >= 3600) return `${Math.floor(sec / 3600)}h ${Math.round((sec % 3600) / 60)}m`;
      return `${Math.round(sec / 60)} min`;
    };

    const formatDate = (dateStr: string, showSeconds = false) => {
      if (!dateStr) return 'N/A';
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} @ ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}${showSeconds ? ':00' : ''}`;
    };

    const isMinPackageActive = matchedPkg && totalDistanceKm < matchedPkg.km;
    const pdfDistanceKm = isMinPackageActive ? matchedPkg.km : totalDistanceKm;

    const addHours = Number(data.formData.additionalHours) || 0;

    // --- Table 1: Trip Identification ---
    const tripConfigBody: (string[])[] = [
      ['Reference Number', data.bookingRefNo || "N/A"],
      ['Journey Type', data.formData.tripType || "Drop"],
      ['Vehicle Model', `${data.formData.vehicleName || "Not Selected"} (${data.formData.maxPersons || 0} Seater)`],
      [isMinPackageActive ? 'Package Distance' : 'Route Distance', `${pdfDistanceKm} KM ${isMinPackageActive ? '(Min. Package)' : '(Est. Total)'}`],
      ['Package Hours', `${matchedPkg?.hrs || 0} Hours Allowance`],
    ];

    if (addHours > 0) {
      tripConfigBody.push(['Additional Hours', `${addHours} Extra Hour(s)`]);
    }

    tripConfigBody.push(['Start Date', formatDate(data.formData.dateTime)]);

    autoTable(doc, {
      startY: currentY,
      head: [['TRIP CONFIGURATION', 'VALUE']],
      body: tripConfigBody,
      theme: 'grid',
      headStyles: { fillColor: secondaryColor, textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: { '0': { fontStyle: 'bold', cellWidth: 50 }, '1': { cellWidth: 'auto' } }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;

    // --- Table 1.5: Package Allowances ---
    if (matchedPkg && data.formData.vehicleType !== 'SUV') {
      const waiteHrRateLabel = (data.formData.tripType === 'Drop' || data.formData.tripType === 'One Way') ? 'Waiting Hour Rate' : 'Extra Hour Rate';
      const allowancesBody = [
        ['Extra KM Rate', `Rs. ${matchedPkg.extraKMRate || 0}`]
      ];
      allowancesBody.push([waiteHrRateLabel, `Rs. ${matchedPkg.extraHrRate1 || 0}`]);

      autoTable(doc, {
        startY: currentY,
        head: [['PACKAGE ALLOWANCES', 'RATE']],
        body: allowancesBody,
        theme: 'grid',
        headStyles: { fillColor: primaryColor, textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 1.5 },
        columnStyles: { '0': { fontStyle: 'bold', cellWidth: 50 }, '1': { halign: 'right', textColor: primaryColor, fontStyle: 'bold' } }
      });
      currentY = (doc as any).lastAutoTable.finalY + 10;
    }

    // --- Table 2: Route Details ---
    const destinations = data.formData.destinations || [];
    const routeBody = [
      ['Pickup Location', data.formData.pickupLocation],
      ...destinations
        .map((d: any) => typeof d === 'string' ? d : d.address)
        .filter((addr: string) => addr && addr.trim() !== "")
        .map((stop: string, i: number) => [`Stop ${i + 1}`, stop]),
      ['Final Dropoff', data.formData.dropoffLocation],
    ];

    autoTable(doc, {
      startY: currentY,
      head: [['ROUTE INFORMATION', 'LOCATION ADDRESS']],
      body: routeBody,
      theme: 'striped',
      headStyles: { fillColor: primaryColor, textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 1.5 },
      columnStyles: { '0': { fontStyle: 'bold', cellWidth: 50 } }
    });

    currentY = (doc as any).lastAutoTable.finalY + 10;

    // --- Table 3: Pricing Summary ---
    const extraKm = Math.max(0, totalDistanceKm - (matchedPkg?.km || 0));
    const extraHrCost = (addHours > 0 && matchedPkg?.extraHrRate1) ? addHours * matchedPkg.extraHrRate1 : 0;
    const basePackageRate = (data.totalPrice || 0) > 0 ? (data.totalPrice + (data.discount || 0) - extraHrCost) : 0;

    const pricingRows: (string[])[] = [
      ['Standard Package Rate', (data.formData.vehicleType === 'SUV' || (data.totalPrice || 0) === 0) ? "Price on Request" : `Rs. ${basePackageRate.toLocaleString()}`],
    ];

    if (addHours > 0 && matchedPkg?.extraHrRate1) {
      pricingRows.push(['Additional Hours', `+ Rs. ${extraHrCost.toLocaleString()} (${addHours}h @ Rs. ${matchedPkg.extraHrRate1}/h)`]);
    }

    if (data.appliedPromo) {
      pricingRows.push(['Promo Discount', `- Rs. ${data.discount?.toLocaleString()}`]);
    }

    pricingRows.push(['TOTAL ESTIMATED PRICE', (data.formData.vehicleType === 'SUV' || (data.totalPrice || 0) === 0) ? "Price on Request" : `Rs. ${data.totalPrice?.toLocaleString()}`]);

    autoTable(doc, {
      startY: currentY,
      head: [['PRICING BREAKDOWN', 'ESTIMATED COST']],
      body: pricingRows,
      theme: 'grid',
      headStyles: { fillColor: secondaryColor, textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 1.5 },
      columnStyles: {
        '0': { fontStyle: 'bold', cellWidth: 50 },
        '1': { halign: 'right', fontStyle: 'bold', textColor: primaryColor }
      },
      didParseCell: (data) => {
        if (data.row.index === pricingRows.length - 1) {
          data.cell.styles.fillColor = [240, 253, 250]; // Teal 50
          data.cell.styles.fontSize = 11;
        }
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    // --- Policy Note ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("Notes & Policies:", 14, currentY);
    currentY += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("• Parking, Highway, and Entrance fees are NOT included and must be paid by the customer.", 14, currentY);
    currentY += 4;
    doc.text("• This is an estimated price based on the provided route. Final price may vary based on actual travel.", 14, currentY);

    currentY += 15;

    // Remove Reference & Call to Action Section as requested
    
    // Floating WhatsApp/Call Buttons at the very bottom of page 1
    const addPdfButton = (x: number, y: number, w: number, h: number, text: string, url: string, color: [number, number, number]) => {
      doc.setFillColor(color[0], color[1], color[2]);
      (doc as any).roundedRect(x, y, w, h, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(text, x + w / 2, y + h / 2 + 1.5, { align: 'center' });
      doc.link(x, y, w, h, { url });
    };
    
    const btnW = 48;
    const btnH = 9;
    const btnY = 275; // Left-aligned at the bottom
    const startX = 14; // Standard left margin
    
    addPdfButton(startX, btnY, btnW, btnH, "Message on WhatsApp", "https://wa.me/94702787787", [37, 211, 102]);
    addPdfButton(startX + btnW + 10, btnY, btnW, btnH, "Call Us Now", "tel:0702787787", [13, 148, 136]);

    // Save PDF
    doc.save(`Senu_Tours_Trip_Estimate_${new Date().getTime()}.pdf`);
    setSummaryDownloaded(true);
  };

  const handleSendRequest = async () => {
    const email = formData.email?.trim() || '';
    const isEmailValid = !email || EMAIL_REGEX.test(email);
    const isPhoneValid = !formData.telephone || PHONE_REGEX.test(formData.telephone);
    if (!isEmailValid || !isPhoneValid || additionalPhoneErrors.some(e => e !== '')) { setSnackbarMessage('Please fix the errors in the form before submitting.'); setSnackbarSeverity('error'); setSnackbarOpen(true); return; }
    if (!formData.name.trim() || !formData.telephone) { setSnackbarMessage('Please fill in all required fields (Name, Telephone).'); setSnackbarSeverity('warning'); setSnackbarOpen(true); return; }
    try {
      const payload = {
        ...formData,
        email: email || undefined,
        destinations: formData.destinations.map(d => d.address).filter(addr => addr.trim() !== ''),
        matchedPackage,
        promoCode: appliedPromo?.code || '',
        discount: discountAmount,
        nightSurcharge: nightSurcharge,
        routeDistance: routeDistance,
        routeDuration: routeDuration,
        totalPrice: totalPrice,
        provinceAdjustment: provinceAdjustmentAmount,
        seasonalAdjustment: seasonalAdjustmentAmount,
        discountPercentage: appliedPromo?.discountType === 'Percentage' ? appliedPromo.discountValue : 0
      };
      const response = await fetch(API_ENDPOINTS.BOOKINGS, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (response.ok) {
        const result = await response.json();
        setSubmittedBookingData({ formData: { ...formData }, totalPrice, rawTotalPrice, basePriceBeforeAdjustment, provinceAdjustmentAmount, seasonalAdjustmentAmount, appliedPromo, bookingRefNo: result.customId || result._id, nightSurcharge, matchedPackage, routeDistance, routeDuration, discount: discountAmount });
        // A saved request is a lead. Staff confirm the hire separately.
        if (response.status === 201 && (result.customId || result._id) && bookingStep.current !== 'submitted') {
          bookingStep.current = 'submitted';
          trackBookingStep('generate_lead');
        }
        setRequestSent(true);
        sessionStorage.removeItem('promo_claimed');
        window.dispatchEvent(new CustomEvent('promo-updated'));
        setFormData({ vehicleType: '', vehicleName: '', tripType: '', pickupLocation: '', dropoffLocation: '', dateTime: '', numberOfDays: '' as any, name: '', telephone: '', additionalPhones: [], email: '', remark: '', maxPersons: 0, maxBags: 0, additionalHours: 0, destinations: [] });
        setAppliedPromo(null); setPromoCodeInput(''); setHasPromoOption(null); setShowRemark(false);
        setPickupCoords(null); setDropoffCoords(null); setStopCoords({});
        setRouteDistance(null); setRouteDuration(null);
      } else {
        const errorData = await response.json();
        setSnackbarMessage(errorData.message || 'Failed to send booking request.'); setSnackbarSeverity('error'); setSnackbarOpen(true);
      }
    } catch { setSnackbarMessage('An error occurred. Please try again later.'); setSnackbarSeverity('error'); setSnackbarOpen(true); }
  };

  const currentCategoryVehicles = sampleVehicles[selectedCategory as keyof typeof sampleVehicles] || { models: [] };

  const isFormDirty = useMemo(() => {
    // Basic check: if pickup or dropoff is filled, or if user was anonymous and entered details
    const hasLocation = formData.pickupLocation.length > 5 || formData.dropoffLocation.length > 5 || formData.destinations.length > 0;
    const hasPersonalDetails = (formData.name !== (user?.name || '') && formData.name.length > 2) ||
      (formData.telephone !== (user?.phone || '') && formData.telephone.length > 5);
    return (hasLocation || hasPersonalDetails) && !requestSent;
  }, [formData, user, requestSent]);

  return {
    // State
    formData, setFormData, routeResponse, minDateTime, openPromoDialog, setOpenPromoDialog,
    promoCodeInput, setPromoCodeInput, appliedPromo, hasPromoOption, setHasPromoOption,
    isPromoLoading, isOfferClaimed, emailError, phoneError, additionalPhoneErrors, requestSent, showRemark,
    setShowRemark, openAuthModal, setOpenAuthModal, showLoginAlert, setShowLoginAlert,
    openRouteViewer, setOpenRouteViewer, openNearbyViewer, setOpenNearbyViewer,
    openPolicyDialog, setOpenPolicyDialog, submittedBookingData, showCloseConfirm,
    setShowCloseConfirm, openDateTimePicker, setOpenDateTimePicker,
    pickerStep, setPickerStep, tempDate, setTempDate, tempTime, setTempTime,
    tempHour, setTempHour, tempMin, setTempMin, tempAmPm, setTempAmPm,
    openDayPicker, setOpenDayPicker, tempDays, setTempDays, pickupCoords,
    setPickupCoords, dropoffCoords, setDropoffCoords, stopCoords, setStopCoords,
    routeDistance, routeDuration, routeLoading, showDropHireSuggestion,
    setShowDropHireSuggestion, acknowledgedDropHireSuggestion,
    setAcknowledgedDropHireSuggestion, bookingRefNo, showCallPopup, setShowCallPopup,
    openVehicleDialog, setOpenVehicleDialog, selectedCategory, openTripTypeDialog, setOpenTripTypeDialog,
    openPersonalDialog, setOpenPersonalDialog, showExtraPrices,
    setSnackbarOpen, setSnackbarMessage, setSnackbarSeverity,
    snackbarOpen, snackbarMessage, snackbarSeverity,
    openPhotosDialog, setOpenPhotosDialog, photosVehicle, setPhotosVehicle,
    showProvinceBlockDialog, setShowProvinceBlockDialog, blockedProvinceName,
    provinceAdjustments, pickupProvince,
    // Computed
    distanceInKm, matchedPackage, minKmRequired, activeAdjustment, extraKmDetail,
    provinceAdjustmentAmount, seasonalAdjustmentAmount, basePriceBeforeAdjustment, getPriceForVehicle, vehiclePricesMap, getMinPriceForCategory,
    vehicleDiscountsMap,
    rawTotalPrice, discountAmount, nightSurcharge, totalPrice, currentCategoryVehicles,
    handleChange, handlePromoSubmit, applyPromoCode, handleViewDirections, handleAddPhone,
    handleRemovePhone, updateAdditionalPhone, handleVehicleCardClick,
    handleVehicleSelect, handleTripTypeSelect, handleRequestBooking,
    handleClosePersonalDialog, handleConfirmClose, downloadTripSummary, handleSendRequest,
    handleSnackbarClose, addDestination, removeDestination, updateDestination,
    isFormDirty,
    getVehicleFolderName,
    showBackConfirm,
    setShowBackConfirm,
    handleConfirmBack,
  };
}

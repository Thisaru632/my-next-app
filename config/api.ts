export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';

export const API_ENDPOINTS = {
    BOOKINGS: `${API_BASE_URL}/api/bookings`,
    CONTACTS: `${API_BASE_URL}/api/contacts`,
    AUTH: `${API_BASE_URL}/api/auth`,
    RATE_CARDS: `${API_BASE_URL}/api/rate-cards`,
    RATE_CARD_CATEGORIES: `${API_BASE_URL}/api/rate-cards/categories`,
    TOUR_PACKAGES: `${API_BASE_URL}/api/tour-packages`,
    PROMO_CODES: `${API_BASE_URL}/api/promo-codes`,
    CUSTOMERS: `${API_BASE_URL}/api/customers`,
    STAFF_GUIDES: `${API_BASE_URL}/api/staff-guides`,
    CAB_SERVICES: `${API_BASE_URL}/api/cab-service`,
    CAB_RATES: `${API_BASE_URL}/api/cab-rates`,
    SIMS: `${API_BASE_URL}/api/sims`,
    VEHICLE_REGISTRATIONS: `${API_BASE_URL}/api/vehicle-registrations`,
    LINKS: `${API_BASE_URL}/api/links`,
    SUPER_TEAM: `${API_BASE_URL}/api/super-team`,
    OFFICE_ASSETS: `${API_BASE_URL}/api/office-assets`,
    DISPATCH_VIEW: `${API_BASE_URL}/api/dispatch-view`,
    INQUIRY_VIEW: `${API_BASE_URL}/api/inquiry-view`,
    QUOTATIONS: `${API_BASE_URL}/api/quotations`,
};

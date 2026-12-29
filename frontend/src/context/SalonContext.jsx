import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';

const SalonContext = createContext(null);

const DEFAULT_SALON = {
  salon_name: 'Lumière Atelier',
  tagline: 'A Sanctuary of Timeless Beauty & Bespoke Self-Care',
  email: 'concierge@lumiereatelier.in',
  phone: '+91 98201 44550',
  address: '14 Jubilee Hills, Road No. 36, Luxury Galleria',
  city: 'Hyderabad',
  opening_time: '09:00:00',
  closing_time: '20:00:00',
  working_days: 'Monday – Sunday',
  currency_symbol: '₹',
  instagram_url: 'https://instagram.com/lumiereatelier',
  facebook_url: 'https://facebook.com/lumiereatelier',
  cancellation_policy:
    'Appointments may be rescheduled or cancelled free of charge up to 4 hours prior to your visit.',
  about_story: '',
};

export function SalonProvider({ children }) {
  const [salonInfo, setSalonInfo] = useState(DEFAULT_SALON);

  const refreshSalonInfo = useCallback(async () => {
    try {
      const { data } = await apiService.getSalonInfo();
      if (data) setSalonInfo(data);
    } catch {
      // Keep default fallback when backend is booting
    }
  }, []);

  useEffect(() => {
    refreshSalonInfo();
  }, [refreshSalonInfo]);

  return (
    <SalonContext.Provider value={{ salonInfo, refreshSalonInfo }}>
      {children}
    </SalonContext.Provider>
  );
}

export function useSalon() {
  return useContext(SalonContext);
}

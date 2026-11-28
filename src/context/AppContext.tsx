import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { checkCurrentAdminSession, fetchPublicBootstrap } from '../lib/api';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_BOOKING_RULES,
  DEFAULT_BUSINESS_HOURS,
  DEFAULT_BUSINESS_INFO,
  DEFAULT_GALLERY_IMAGES,
  DEFAULT_SERVICES,
} from '../lib/constants';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AboutContent,
  BookingRules,
  BusinessHour,
  BusinessInfo,
  ClosedDay,
  GalleryImage,
  Service,
} from '../types';

interface AdminSessionState {
  loading: boolean;
  authenticated: boolean;
  isAdmin: boolean;
  email: string | null;
  localPreviewMode: boolean;
}

interface AppContextValue {
  loading: boolean;
  businessInfo: BusinessInfo;
  bookingRules: BookingRules;
  aboutContent: AboutContent;
  businessHours: BusinessHour[];
  closedDays: ClosedDay[];
  services: Service[];
  allServices: Service[];
  galleryImages: GalleryImage[];
  adminSession: AdminSessionState;
  refreshPublicData: () => Promise<void>;
  refreshAdminSession: () => Promise<void>;
  enterLocalPreviewAdmin: () => void;
  logoutAdmin: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>(DEFAULT_BUSINESS_INFO);
  const [bookingRules, setBookingRules] = useState<BookingRules>(DEFAULT_BOOKING_RULES);
  const [aboutContent, setAboutContent] = useState<AboutContent>(DEFAULT_ABOUT_CONTENT);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>(DEFAULT_BUSINESS_HOURS);
  const [closedDays, setClosedDays] = useState<ClosedDay[]>([]);
  // The sample services have fake ids: never offer them for booking on a real database
  const initialServices = isSupabaseConfigured ? [] : DEFAULT_SERVICES;
  const [services, setServices] = useState<Service[]>(initialServices);
  const [allServices, setAllServices] = useState<Service[]>(initialServices);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(DEFAULT_GALLERY_IMAGES);

  const [adminSession, setAdminSession] = useState<AdminSessionState>({
    loading: true,
    authenticated: false,
    isAdmin: false,
    email: null,
    localPreviewMode: false,
  });

  const refreshPublicData = useCallback(async () => {
    try {
      const data = await fetchPublicBootstrap();
      setBusinessInfo(data.business_info);
      setBookingRules(data.booking_rules);
      setAboutContent(data.about_content);
      setBusinessHours(data.business_hours);
      setClosedDays(data.closed_days);
      setServices(data.services);
      setAllServices(data.all_services);
      setGalleryImages(data.gallery_images);
    } catch {
      // Keep default fallback values if network fails temporarily
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminSession = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setAdminSession((prev) => ({
        ...prev,
        loading: false,
        authenticated: prev.localPreviewMode,
        isAdmin: prev.localPreviewMode,
        email: prev.localPreviewMode ? 'Anteprima Locale' : null,
      }));
      return;
    }
    try {
      const res = await checkCurrentAdminSession();
      setAdminSession({
        loading: false,
        authenticated: res.authenticated,
        isAdmin: res.isAdmin,
        email: res.email,
        localPreviewMode: false,
      });
    } catch {
      setAdminSession({
        loading: false,
        authenticated: false,
        isAdmin: false,
        email: null,
        localPreviewMode: false,
      });
    }
  }, []);

  const enterLocalPreviewAdmin = useCallback(() => {
    if (isSupabaseConfigured) return;
    setAdminSession({
      loading: false,
      authenticated: true,
      isAdmin: true,
      email: 'Anteprima Locale',
      localPreviewMode: true,
    });
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setAdminSession({
      loading: false,
      authenticated: false,
      isAdmin: false,
      email: null,
      localPreviewMode: false,
    });
  }, []);

  useEffect(() => {
    refreshPublicData();
    refreshAdminSession();

    if (isSupabaseConfigured && supabase) {
      let lastUserId: string | null | undefined;
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        const userId = session?.user.id ?? null;
        const userChanged = lastUserId !== undefined && lastUserId !== userId;
        lastUserId = userId;
        // Deferred: calling Supabase inside this callback can deadlock the auth client
        setTimeout(() => {
          refreshAdminSession();
          // Admins can also read inactive services, so reload after login/logout
          if (userChanged) refreshPublicData();
        }, 0);
      });
      return () => {
        sub.subscription.unsubscribe();
      };
    }
  }, [refreshPublicData, refreshAdminSession]);

  return (
    <AppContext.Provider
      value={{
        loading,
        businessInfo,
        bookingRules,
        aboutContent,
        businessHours,
        closedDays,
        services,
        allServices,
        galleryImages,
        adminSession,
        refreshPublicData,
        refreshAdminSession,
        enterLocalPreviewAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve essere usato dentro AppProvider');
  return ctx;
}

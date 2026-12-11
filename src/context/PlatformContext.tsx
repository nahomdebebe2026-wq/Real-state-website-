import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Agent,
  AppView,
  Category,
  CmsPage,
  CurrencyCode,
  Favorite,
  HomepageSection,
  Inquiry,
  LocationItem,
  NavigationMenuItem,
  Property,
  SiteSettings,
  Testimonial,
  ViewingRequest,
} from '../types';
import {
  SAMPLE_AGENTS,
  SAMPLE_CATEGORIES,
  SAMPLE_HOMEPAGE_SECTIONS,
  SAMPLE_LOCATIONS,
  SAMPLE_NAV_ITEMS,
  SAMPLE_PAGES,
  SAMPLE_PROPERTIES,
  SAMPLE_SITE_SETTINGS,
  SAMPLE_TESTIMONIALS,
} from '../data/seedData';
import {
  fetchAgents,
  fetchAllHomepageSectionsAdmin,
  fetchAllNavItemsAdmin,
  fetchAllPagesAdmin,
  fetchAllPropertiesAdmin,
  fetchAllTestimonialsAdmin,
  fetchAgentProperties,
  fetchCategories,
  fetchInquiries,
  fetchLocations,
  fetchPublicPages,
  fetchPublicProperties,
  fetchSiteSettings,
  fetchUserFavorites,
  fetchViewingRequests,
  fetchVisibleHomepageSections,
  fetchVisibleNavItems,
  fetchVisibleTestimonials,
  toggleFavoriteInDb,
} from '../services/firestoreService';
import {
  ActiveExchangeRates,
  DEFAULT_FALLBACK_RATES,
  fetchLiveEtbRates,
  normalizeDisplayCurrency,
  resolveEffectiveRates,
} from '../services/exchangeRateService';
import { useAuth } from './AuthContext';

const CURRENCY_STORAGE_KEY = 'estately_display_currency';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface PlatformContextValue {
  view: AppView;
  navigate: (next: AppView) => void;
  loadingCatalog: boolean;
  usingSampleFallback: boolean;
  properties: Property[];
  allManageableProperties: Property[];
  agents: Agent[];
  categories: Category[];
  locations: LocationItem[];
  pages: CmsPage[];
  allPages: CmsPage[];
  homepageSections: HomepageSection[];
  allHomepageSections: HomepageSection[];
  navItems: NavigationMenuItem[];
  allNavItems: NavigationMenuItem[];
  siteSettings: SiteSettings;
  testimonials: Testimonial[];
  allTestimonials: Testimonial[];
  favorites: Favorite[];
  favoriteIds: Set<string>;
  inquiries: Inquiry[];
  viewingRequests: ViewingRequest[];
  displayCurrency: CurrencyCode;
  setDisplayCurrency: (currency: CurrencyCode) => void;
  exchangeRates: ActiveExchangeRates;
  previewMode: boolean;
  setPreviewMode: (enabled: boolean) => void;
  draftSettings: SiteSettings | null;
  setDraftSettings: (settings: SiteSettings | null) => void;
  draftSections: HomepageSection[] | null;
  setDraftSections: (sections: HomepageSection[] | null) => void;
  effectiveSettings: SiteSettings;
  effectiveSections: HomepageSection[];
  toggleFavorite: (propertyId: string) => Promise<void>;
  refreshCatalog: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  toasts: ToastMessage[];
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, role, isAdmin, isAgent, setAuthModalOpen, userProfile, lastAuthSuccess } = useAuth();

  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      try {
        const pendingRedirect = window.sessionStorage.getItem('estately_google_redirect_pending') === '1';
        const savedView = window.sessionStorage.getItem('estately_last_view');
        if (pendingRedirect && savedView) {
          return JSON.parse(savedView) as AppView;
        }
        const path = window.location.pathname.replace(/\/+$/, '');
        if (path === '/explore') return { type: 'explore' };
        if (path === '/agents') return { type: 'agents' };
        if (path === '/account') return { type: 'account', tab: 'favorites' };
        if (path === '/admin') return { type: 'admin', tab: 'overview' };
        if (path.startsWith('/page/')) {
          const slug = path.replace('/page/', '');
          if (slug) return { type: 'page', slug };
        }
      } catch {
        // ignore storage/URL parse failures
      }
    }
    return { type: 'home' };
  });
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [usingSampleFallback, setUsingSampleFallback] = useState(false);

  const [properties, setProperties] = useState<Property[]>(SAMPLE_PROPERTIES);
  const [allManageableProperties, setAllManageableProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>(SAMPLE_AGENTS);
  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [locations, setLocations] = useState<LocationItem[]>(SAMPLE_LOCATIONS);
  const [pages, setPages] = useState<CmsPage[]>(SAMPLE_PAGES);
  const [allPages, setAllPages] = useState<CmsPage[]>([]);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>(SAMPLE_HOMEPAGE_SECTIONS);
  const [allHomepageSections, setAllHomepageSections] = useState<HomepageSection[]>([]);
  const [navItems, setNavItems] = useState<NavigationMenuItem[]>(SAMPLE_NAV_ITEMS);
  const [allNavItems, setAllNavItems] = useState<NavigationMenuItem[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(SAMPLE_SITE_SETTINGS);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(SAMPLE_TESTIMONIALS);
  const [allTestimonials, setAllTestimonials] = useState<Testimonial[]>([]);

  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [viewingRequests, setViewingRequests] = useState<ViewingRequest[]>([]);

  const [displayCurrency, setDisplayCurrencyState] = useState<CurrencyCode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
        if (stored) return normalizeDisplayCurrency(stored);
      } catch {
        // ignore storage access issues
      }
    }
    return 'ETB';
  });
  const [liveRates, setLiveRates] = useState<ActiveExchangeRates | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [draftSettings, setDraftSettings] = useState<SiteSettings | null>(null);
  const [draftSections, setDraftSections] = useState<HomepageSection[] | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const setDisplayCurrency = useCallback((currency: CurrencyCode) => {
    const normalized = normalizeDisplayCurrency(currency);
    setDisplayCurrencyState(normalized);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem('estately_last_view', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (userProfile?.preferredCurrency) {
      setDisplayCurrencyState(normalizeDisplayCurrency(userProfile.preferredCurrency));
    }
  }, [userProfile?.preferredCurrency]);

  useEffect(() => {
    let cancelled = false;
    fetchLiveEtbRates()
      .then((rates) => {
        if (!cancelled) {
          setLiveRates(rates);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveRates(DEFAULT_FALLBACK_RATES);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [
        dbProps,
        dbAgents,
        dbCats,
        dbLocs,
        dbPages,
        dbSections,
        dbNav,
        dbSettings,
        dbTests,
      ] = await Promise.all([
        fetchPublicProperties(),
        fetchAgents(),
        fetchCategories(),
        fetchLocations(),
        fetchPublicPages(),
        fetchVisibleHomepageSections(),
        fetchVisibleNavItems(),
        fetchSiteSettings(),
        fetchVisibleTestimonials(),
      ]);

      const hasFirestoreCatalog = dbProps.length > 0 || dbSettings !== null;
      setUsingSampleFallback(!hasFirestoreCatalog);

      setProperties(dbProps.length > 0 ? dbProps : SAMPLE_PROPERTIES);
      setAgents(dbAgents.length > 0 ? dbAgents : SAMPLE_AGENTS);
      setCategories(dbCats.length > 0 ? dbCats : SAMPLE_CATEGORIES);
      setLocations(dbLocs.length > 0 ? dbLocs : SAMPLE_LOCATIONS);
      setPages(dbPages.length > 0 ? dbPages : SAMPLE_PAGES);
      setHomepageSections(dbSections.length > 0 ? dbSections : SAMPLE_HOMEPAGE_SECTIONS);
      setNavItems(dbNav.length > 0 ? dbNav : SAMPLE_NAV_ITEMS);
      setSiteSettings(dbSettings || SAMPLE_SITE_SETTINGS);
      setTestimonials(dbTests.length > 0 ? dbTests : SAMPLE_TESTIMONIALS);
    } catch (error) {
      console.error('Catalog load notice:', error);
      setUsingSampleFallback(true);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!authReady || !firebaseUser) {
      setFavorites([]);
      setInquiries([]);
      setViewingRequests([]);
      setAllManageableProperties([]);
      setAllPages([]);
      setAllHomepageSections([]);
      setAllNavItems([]);
      setAllTestimonials([]);
      return;
    }

    try {
      const [favs, inqs, views] = await Promise.all([
        fetchUserFavorites(firebaseUser.uid),
        fetchInquiries(firebaseUser.uid, role),
        fetchViewingRequests(firebaseUser.uid, role),
      ]);
      setFavorites(favs);
      setInquiries(inqs);
      setViewingRequests(views);

      if (isAdmin) {
        const [adminProps, adminPages, adminSections, adminNav, adminTests] = await Promise.all([
          fetchAllPropertiesAdmin(),
          fetchAllPagesAdmin(),
          fetchAllHomepageSectionsAdmin(),
          fetchAllNavItemsAdmin(),
          fetchAllTestimonialsAdmin(),
        ]);
        setAllManageableProperties(adminProps);
        setAllPages(adminPages);
        setAllHomepageSections(adminSections);
        setAllNavItems(adminNav);
        setAllTestimonials(adminTests);
      } else if (isAgent) {
        const agentProps = await fetchAgentProperties(firebaseUser.uid);
        setAllManageableProperties(agentProps);
      }
    } catch (error) {
      console.error('User data load error:', error);
    }
  }, [authReady, firebaseUser, role, isAdmin, isAgent]);

  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;
    const path = window.location.pathname.replace(/\/+$/, '');
    if (path === '/login' || path === '/register') {
      if (!firebaseUser) {
        setAuthModalOpen(true);
      }
      window.history.replaceState({}, document.title, '/');
    }
  }, [authReady, firebaseUser, setAuthModalOpen]);

  useEffect(() => {
    if (lastAuthSuccess) {
      showToast(`Signed in as ${lastAuthSuccess.email || lastAuthSuccess.displayName}.`, 'success');
    }
  }, [lastAuthSuccess, showToast]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (authReady) {
      void refreshUserData();
    }
  }, [authReady, refreshUserData]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((f) => f.propertyId)),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        showToast('Sign in with Google to save favorite properties.', 'info');
        return;
      }
      const currentlyFav = favoriteIds.has(propertyId);
      try {
        await toggleFavoriteInDb(firebaseUser.uid, propertyId, currentlyFav);
        const updated = await fetchUserFavorites(firebaseUser.uid);
        setFavorites(updated);
        showToast(currentlyFav ? 'Removed from saved properties.' : 'Saved to your favorites.', 'success');
      } catch (error) {
        console.error(error);
        showToast('Could not update saved property.', 'error');
      }
    },
    [firebaseUser, favoriteIds, setAuthModalOpen, showToast]
  );

  const effectiveSettings = previewMode && draftSettings ? draftSettings : siteSettings;
  const effectiveSections = useMemo(
    () =>
      previewMode && draftSections
        ? draftSections.filter((s) => s.visible).sort((a, b) => a.order - b.order)
        : homepageSections,
    [previewMode, draftSections, homepageSections]
  );

  const exchangeRates = useMemo(
    () => resolveEffectiveRates(liveRates, effectiveSettings.exchangeRates),
    [liveRates, effectiveSettings.exchangeRates]
  );

  // Sync document title & meta description dynamically with CMS
  useEffect(() => {
    if (view.type === 'page') {
      const activePage = (isAdmin && allPages.length > 0 ? allPages : pages).find((p) => p.slug === view.slug);
      if (activePage) {
        document.title = activePage.seoTitle || `${activePage.title} | ${effectiveSettings.brandName}`;
        return;
      }
    }
    document.title = effectiveSettings.seoDefaultTitle || `${effectiveSettings.brandName} — ${effectiveSettings.tagline}`;
  }, [view, effectiveSettings, pages, allPages, isAdmin]);

  const platformContextValue = useMemo<PlatformContextValue>(
    () => ({
      view,
      navigate,
      loadingCatalog,
      usingSampleFallback,
      properties,
      allManageableProperties,
      agents,
      categories,
      locations,
      pages,
      allPages,
      homepageSections,
      allHomepageSections,
      navItems,
      allNavItems,
      siteSettings,
      testimonials,
      allTestimonials,
      favorites,
      favoriteIds,
      inquiries,
      viewingRequests,
      displayCurrency,
      setDisplayCurrency,
      exchangeRates,
      previewMode,
      setPreviewMode,
      draftSettings,
      setDraftSettings,
      draftSections,
      setDraftSections,
      effectiveSettings,
      effectiveSections,
      toggleFavorite,
      refreshCatalog,
      refreshUserData,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      view,
      navigate,
      loadingCatalog,
      usingSampleFallback,
      properties,
      allManageableProperties,
      agents,
      categories,
      locations,
      pages,
      allPages,
      homepageSections,
      allHomepageSections,
      navItems,
      allNavItems,
      siteSettings,
      testimonials,
      allTestimonials,
      favorites,
      favoriteIds,
      inquiries,
      viewingRequests,
      displayCurrency,
      setDisplayCurrency,
      exchangeRates,
      previewMode,
      draftSettings,
      draftSections,
      effectiveSettings,
      effectiveSections,
      toggleFavorite,
      refreshCatalog,
      refreshUserData,
      toasts,
      showToast,
      dismissToast,
    ]
  );

  return (
    <PlatformContext.Provider value={platformContextValue}>
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}

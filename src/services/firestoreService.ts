import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ActivityLog,
  Agent,
  Category,
  CmsPage,
  ExchangeRatesConfig,
  Favorite,
  HomepageSection,
  Inquiry,
  LocationItem,
  MediaAsset,
  NavigationMenuItem,
  Property,
  SiteSettings,
  Testimonial,
  UserProfile,
  UserRole,
  ViewingRequest,
} from '../types';
import {
  SAMPLE_AGENTS,
  SAMPLE_CATEGORIES,
  SAMPLE_HOMEPAGE_SECTIONS,
  SAMPLE_LOCATIONS,
  SAMPLE_MEDIA_ASSETS,
  SAMPLE_NAV_ITEMS,
  SAMPLE_PAGES,
  SAMPLE_PROPERTIES,
  SAMPLE_SITE_SETTINGS,
  SAMPLE_TESTIMONIALS,
} from '../data/seedData';
import { clampString, generateId, sanitizeId, sanitizeSlug, sanitizeStringArray } from '../utils/formatters';

// Public Catalog Reads

export async function fetchPublicProperties(): Promise<Property[]> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('status', 'in', ['published', 'sold', 'rented']),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Property), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function fetchAllPropertiesAdmin(): Promise<Property[]> {
  try {
    const q = query(collection(db, 'properties'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Property), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function fetchAgentProperties(agentUid: string): Promise<Property[]> {
  try {
    const q = query(
      collection(db, 'properties'),
      where('agentUid', '==', agentUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Property), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function fetchAgents(): Promise<Agent[]> {
  try {
    const q = query(collection(db, 'agents'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Agent), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agents');
  }
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Category), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchLocations(): Promise<LocationItem[]> {
  try {
    const q = query(collection(db, 'locations'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as LocationItem), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'locations');
  }
}

export async function fetchPublicPages(): Promise<CmsPage[]> {
  try {
    const q = query(
      collection(db, 'pages'),
      where('status', '==', 'published'),
      where('visibility', '==', 'public'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as CmsPage), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }
}

export async function fetchAllPagesAdmin(): Promise<CmsPage[]> {
  try {
    const q = query(collection(db, 'pages'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as CmsPage), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }
}

export async function fetchVisibleHomepageSections(): Promise<HomepageSection[]> {
  try {
    const q = query(
      collection(db, 'homepageSections'),
      where('visible', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as HomepageSection), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'homepageSections');
  }
}

export async function fetchAllHomepageSectionsAdmin(): Promise<HomepageSection[]> {
  try {
    const q = query(collection(db, 'homepageSections'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as HomepageSection), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'homepageSections');
  }
}

export async function fetchVisibleNavItems(): Promise<NavigationMenuItem[]> {
  try {
    const q = query(
      collection(db, 'navigationMenus'),
      where('visible', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as NavigationMenuItem), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'navigationMenus');
  }
}

export async function fetchAllNavItemsAdmin(): Promise<NavigationMenuItem[]> {
  try {
    const q = query(collection(db, 'navigationMenus'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as NavigationMenuItem), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'navigationMenus');
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'default'));
    if (!snap.exists()) return null;
    return { ...(snap.data() as SiteSettings), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/default');
  }
}

export async function fetchVisibleTestimonials(): Promise<Testimonial[]> {
  try {
    const q = query(
      collection(db, 'testimonials'),
      where('published', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Testimonial), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testimonials');
  }
}

export async function fetchAllTestimonialsAdmin(): Promise<Testimonial[]> {
  try {
    const q = query(collection(db, 'testimonials'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Testimonial), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testimonials');
  }
}

// User Favorites, Inquiries & Viewing Requests

export async function fetchUserFavorites(uid: string): Promise<Favorite[]> {
  try {
    const q = query(collection(db, 'favorites'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Favorite), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'favorites');
  }
}

export async function toggleFavoriteInDb(
  uid: string,
  propertyId: string,
  isCurrentlyFav: boolean
): Promise<void> {
  const favId = sanitizeId(`${uid}_${propertyId}`);
  const ref = doc(db, 'favorites', favId);
  try {
    if (isCurrentlyFav) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        id: favId,
        userId: uid,
        propertyId: sanitizeId(propertyId),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isCurrentlyFav ? OperationType.DELETE : OperationType.CREATE, `favorites/${favId}`);
  }
}

export async function fetchInquiries(uid: string, role: UserRole): Promise<Inquiry[]> {
  try {
    const col = collection(db, 'inquiries');
    const q =
      role === 'admin'
        ? query(col, limit(100))
        : role === 'agent'
        ? query(col, where('agentUid', '==', uid), limit(100))
        : query(col, where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Inquiry), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function createInquiry(input: {
  propertyId: string;
  propertyTitle: string;
  propertyReference?: string;
  userId: string;
  agentId: string;
  agentUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  message: string;
}): Promise<Inquiry> {
  const id = generateId('inq');
  const payload = {
    id,
    propertyId: sanitizeId(input.propertyId),
    propertyTitle: clampString(input.propertyTitle, 160),
    propertyReference: clampString(input.propertyReference || '', 40),
    userId: sanitizeId(input.userId),
    agentId: clampString(input.agentId, 128),
    agentUid: sanitizeId(input.agentUid),
    customerName: clampString(input.customerName, 120),
    customerEmail: clampString(input.customerEmail, 200),
    customerPhone: clampString(input.customerPhone || '', 40),
    message: clampString(input.message, 2000),
    status: 'new' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'inquiries', id), payload);
    return { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function updateInquiryStatus(
  id: string,
  status: 'new' | 'replied' | 'closed',
  agentNotes?: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      agentNotes: clampString(agentNotes || '', 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${id}`);
  }
}

export async function fetchViewingRequests(uid: string, role: UserRole): Promise<ViewingRequest[]> {
  try {
    const col = collection(db, 'viewingRequests');
    const q =
      role === 'admin'
        ? query(col, limit(100))
        : role === 'agent'
        ? query(col, where('agentUid', '==', uid), limit(100))
        : query(col, where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ViewingRequest), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'viewingRequests');
  }
}

export async function createViewingRequest(input: {
  propertyId: string;
  propertyTitle: string;
  userId: string;
  agentId: string;
  agentUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  preferredDate: string;
  preferredTime: string;
  viewingMode: 'in-person' | 'private-video';
  notes?: string;
}): Promise<ViewingRequest> {
  const id = generateId('view');
  const payload = {
    id,
    propertyId: sanitizeId(input.propertyId),
    propertyTitle: clampString(input.propertyTitle, 160),
    userId: sanitizeId(input.userId),
    agentId: clampString(input.agentId, 128),
    agentUid: sanitizeId(input.agentUid),
    customerName: clampString(input.customerName, 120),
    customerEmail: clampString(input.customerEmail, 200),
    customerPhone: clampString(input.customerPhone || '', 40),
    preferredDate: clampString(input.preferredDate, 30),
    preferredTime: clampString(input.preferredTime, 30),
    viewingMode: input.viewingMode,
    notes: clampString(input.notes || '', 1000),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'viewingRequests', id), payload);
    return { ...payload, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `viewingRequests/${id}`);
  }
}

export async function updateViewingRequestStatus(
  id: string,
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'viewingRequests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `viewingRequests/${id}`);
  }
}

// Property Management

export async function saveProperty(
  property: Omit<Property, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const id = sanitizeId(property.id || generateId('prop'));
  const sanitized = {
    id,
    reference: clampString(property.reference, 40) || `ETH-${Date.now().toString().slice(-6)}`,
    title: clampString(property.title, 160),
    description: clampString(property.description, 5000),
    price: Math.max(0, Math.min(Number(property.price) || 0, 5000000000)),
    currency: property.currency || 'ETB',
    listingType: property.listingType,
    propertyType: clampString(property.propertyType, 60) || 'Residence',
    category: clampString(property.category, 60) || 'Luxury Villas',
    city: clampString(property.city, 80) || 'Addis Ababa',
    neighborhood: clampString(property.neighborhood, 100) || 'Demo Location 01',
    address: clampString(property.address, 200) || 'Demo Address — Not a Real Location',
    lat: typeof property.lat === 'number' && !Number.isNaN(property.lat) ? property.lat : 0,
    lng: typeof property.lng === 'number' && !Number.isNaN(property.lng) ? property.lng : 0,
    bedrooms: Math.max(0, Math.min(50, Number(property.bedrooms) || 0)),
    bathrooms: Math.max(0, Math.min(50, Number(property.bathrooms) || 0)),
    areaSqm: Math.max(1, Math.min(500000, Number(property.areaSqm) || 100)),
    parking: Math.max(0, Math.min(500, Number(property.parking) || 0)),
    furnished: property.furnished,
    amenities: sanitizeStringArray(property.amenities, 30, 80),
    features: sanitizeStringArray(property.features, 30, 120),
    nearbyFacilities: sanitizeStringArray(property.nearbyFacilities, 20, 100),
    mainImageUrl: clampString(property.mainImageUrl, 600),
    galleryUrls: sanitizeStringArray(property.galleryUrls, 20, 600),
    videoUrl: clampString(property.videoUrl || '', 600),
    virtualTourUrl: clampString(property.virtualTourUrl || '', 600),
    floorPlanUrl: clampString(property.floorPlanUrl || '', 600),
    imageCaptions: sanitizeStringArray(property.imageCaptions, 20, 200),
    agentId: clampString(property.agentId, 128),
    agentUid: sanitizeId(property.agentUid),
    status: property.status,
    featured: Boolean(property.featured),
    verified: false,
    isSample: Boolean(property.isSample ?? true),
    viewsCount: Math.max(0, Number(property.viewsCount) || 0),
    modelPreset: property.modelPreset || 'villa',
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'properties', id), {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingSnap = await getDoc(doc(db, 'properties', id));
      if (!existingSnap.exists()) {
        await setDoc(doc(db, 'properties', id), {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'properties', id), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await logActivity(
      actorUid,
      actorName,
      isNew ? 'CREATE_PROPERTY' : 'UPDATE_PROPERTY',
      'property',
      id,
      `${isNew ? 'Created' : 'Updated'} listing: ${sanitized.title}`
    );
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `properties/${id}`);
  }
}

export async function deleteProperty(id: string, actorUid: string, actorName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'properties', id));
    await logActivity(actorUid, actorName, 'DELETE_PROPERTY', 'property', id, `Deleted property ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `properties/${id}`);
  }
}

// CMS Content & Settings

function sanitizeExchangeRates(rates?: ExchangeRatesConfig): ExchangeRatesConfig | undefined {
  if (!rates) return undefined;
  const usd = Number(rates.etbPerUsd);
  const eur = Number(rates.etbPerEur);
  if (!Number.isFinite(usd) || usd <= 0 || usd > 100000) return undefined;
  if (!Number.isFinite(eur) || eur <= 0 || eur > 100000) return undefined;
  return {
    etbPerUsd: Number(usd.toFixed(4)),
    etbPerEur: Number(eur.toFixed(4)),
    mode: rates.mode === 'manual' ? 'manual' : 'live',
    sourceLabel: clampString(rates.sourceLabel || 'Open Exchange Reference', 80),
    updatedDate: clampString(rates.updatedDate || 'Indicative Rate', 40),
  };
}

export async function saveSiteSettings(
  settings: SiteSettings,
  actorUid: string,
  actorName: string
): Promise<void> {
  const cleanRates = sanitizeExchangeRates(settings.exchangeRates);
  const payload: Record<string, unknown> = {
    id: 'default',
    brandName: clampString(settings.brandName, 80) || 'ESTATELY',
    tagline: clampString(settings.tagline, 160),
    logoUrl: clampString(settings.logoUrl || '', 600),
    faviconUrl: clampString(settings.faviconUrl || '', 600),
    primaryColor: clampString(settings.primaryColor || '#0D2B22', 20),
    accentColor: clampString(settings.accentColor || '#C89D46', 20),
    headingFont: clampString(settings.headingFont || 'Cormorant Garamond', 80),
    bodyFont: clampString(settings.bodyFont || 'Plus Jakarta Sans', 80),
    heroHeadline: clampString(settings.heroHeadline, 180),
    heroSubtitle: clampString(settings.heroSubtitle, 400),
    heroImageUrl: clampString(settings.heroImageUrl, 600),
    hero3DEnabled: Boolean(settings.hero3DEnabled),
    showHeroSearch: Boolean(settings.showHeroSearch),
    promoBannerText: clampString(settings.promoBannerText || '', 200),
    promoBannerVisible: Boolean(settings.promoBannerVisible),
    contactEmail: clampString(settings.contactEmail, 200),
    contactPhone: clampString(settings.contactPhone, 40),
    officeAddress: clampString(settings.officeAddress || '', 300),
    footerDescription: clampString(settings.footerDescription || '', 400),
    socialLinks: settings.socialLinks || {},
    seoDefaultTitle: clampString(settings.seoDefaultTitle || '', 160),
    seoDefaultDescription: clampString(settings.seoDefaultDescription || '', 320),
    updatedAt: serverTimestamp(),
  };
  if (cleanRates) {
    payload.exchangeRates = cleanRates;
  }
  try {
    await setDoc(doc(db, 'siteSettings', 'default'), payload);
    await logActivity(
      actorUid,
      actorName,
      'UPDATE_SETTINGS',
      'siteSettings',
      'default',
      'Updated global site branding, hero, and currency exchange settings'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/default');
  }
}

export async function saveHomepageSection(
  section: HomepageSection,
  isNew: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const id = sanitizeId(section.id || generateId('sec'));
  const payload = {
    id,
    type: section.type,
    title: clampString(section.title, 160),
    subtitle: clampString(section.subtitle || '', 400),
    eyebrow: clampString(section.eyebrow || '', 80),
    body: clampString(section.body || '', 3000),
    imageUrl: clampString(section.imageUrl || '', 600),
    ctaLabel: clampString(section.ctaLabel || '', 60),
    ctaLink: clampString(section.ctaLink || '', 300),
    backgroundTone: section.backgroundTone,
    maxItems: Math.max(1, Math.min(24, Number(section.maxItems) || 6)),
    order: Number(section.order) || 1,
    visible: Boolean(section.visible),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'homepageSections', id), payload);
    await logActivity(
      actorUid,
      actorName,
      isNew ? 'CREATE_SECTION' : 'UPDATE_SECTION',
      'homepageSection',
      id,
      `Saved homepage block: ${payload.title}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homepageSections/${id}`);
  }
}

export async function deleteHomepageSection(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homepageSections', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homepageSections/${id}`);
  }
}

export async function saveCmsPage(
  page: Omit<CmsPage, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  actorUid: string,
  actorName: string
): Promise<void> {
  const id = sanitizeId(page.id || generateId('page'));
  const slug = sanitizeSlug(page.slug || page.title);
  const payload = {
    id,
    title: clampString(page.title, 160),
    slug,
    description: clampString(page.description, 500),
    heroImageUrl: clampString(page.heroImageUrl || '', 600),
    sections: (page.sections || []).slice(0, 20),
    status: page.status,
    visibility: page.visibility,
    seoTitle: clampString(page.seoTitle || page.title, 160),
    seoDescription: clampString(page.seoDescription || page.description, 320),
    ogImageUrl: clampString(page.ogImageUrl || '', 600),
    noIndex: Boolean(page.noIndex),
  };
  try {
    const existingSnap = await getDoc(doc(db, 'pages', id));
    if (!existingSnap.exists()) {
      await setDoc(doc(db, 'pages', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'pages', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
    await logActivity(
      actorUid,
      actorName,
      isNew ? 'CREATE_PAGE' : 'UPDATE_PAGE',
      'page',
      id,
      `Saved CMS page /${slug} (${payload.status})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pages/${id}`);
  }
}

export async function deleteCmsPage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${id}`);
  }
}

export async function saveNavMenuItem(item: NavigationMenuItem): Promise<void> {
  const id = sanitizeId(item.id || generateId('nav'));
  const payload = {
    id,
    label: clampString(item.label, 50),
    href: clampString(item.href, 200),
    location: item.location,
    order: Number(item.order) || 1,
    visible: Boolean(item.visible),
  };
  try {
    await setDoc(doc(db, 'navigationMenus', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `navigationMenus/${id}`);
  }
}

export async function deleteNavMenuItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'navigationMenus', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `navigationMenus/${id}`);
  }
}

export async function saveCategory(cat: Category): Promise<void> {
  const id = sanitizeId(cat.id || generateId('cat'));
  try {
    await setDoc(doc(db, 'categories', id), {
      id,
      name: clampString(cat.name, 80),
      slug: sanitizeSlug(cat.slug || cat.name),
      description: clampString(cat.description, 400),
      imageUrl: clampString(cat.imageUrl || '', 600),
      order: Number(cat.order) || 1,
      visible: Boolean(cat.visible),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveLocation(loc: LocationItem): Promise<void> {
  const id = sanitizeId(loc.id || generateId('loc'));
  try {
    await setDoc(doc(db, 'locations', id), {
      id,
      city: clampString(loc.city, 80),
      country: clampString(loc.country, 80),
      neighborhood: clampString(loc.neighborhood || '', 100),
      summary: clampString(loc.summary, 500),
      imageUrl: clampString(loc.imageUrl, 600),
      featured: Boolean(loc.featured),
      order: Number(loc.order) || 1,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `locations/${id}`);
  }
}

export async function saveAgentProfile(agent: Omit<Agent, 'createdAt' | 'updatedAt'>): Promise<void> {
  const id = sanitizeId(agent.id || generateId('agent'));
  const payload = {
    id,
    uid: sanitizeId(agent.uid || id),
    name: clampString(agent.name, 100),
    title: clampString(agent.title, 100),
    bio: clampString(agent.bio, 1500),
    email: clampString(agent.email, 200),
    phone: clampString(agent.phone, 40),
    photoUrl: clampString(agent.photoUrl, 600),
    specialties: sanitizeStringArray(agent.specialties, 15, 60),
    languages: sanitizeStringArray(agent.languages, 15, 40),
    city: clampString(agent.city, 80),
    active: Boolean(agent.active),
    isSample: Boolean(agent.isSample),
  };
  try {
    const snap = await getDoc(doc(db, 'agents', id));
    if (!snap.exists()) {
      await setDoc(doc(db, 'agents', id), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'agents', id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `agents/${id}`);
  }
}

export async function saveTestimonial(item: Testimonial): Promise<void> {
  const id = sanitizeId(item.id || generateId('test'));
  try {
    await setDoc(doc(db, 'testimonials', id), {
      id,
      authorName: clampString(item.authorName, 100),
      authorRole: clampString(item.authorRole, 120),
      location: clampString(item.location || '', 100),
      quote: clampString(item.quote, 1000),
      published: Boolean(item.published),
      isSample: Boolean(item.isSample),
      order: Number(item.order) || 1,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `testimonials/${id}`);
  }
}

export async function fetchMediaLibrary(): Promise<MediaAsset[]> {
  try {
    const q = query(collection(db, 'mediaLibrary'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as MediaAsset), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'mediaLibrary');
  }
}

export async function saveMediaAsset(asset: Omit<MediaAsset, 'createdAt'>): Promise<void> {
  const id = sanitizeId(asset.id || generateId('media'));
  try {
    await setDoc(doc(db, 'mediaLibrary', id), {
      id,
      title: clampString(asset.title, 120),
      url: clampString(asset.url, 600),
      altText: clampString(asset.altText, 240),
      collection: clampString(asset.collection, 60),
      uploadedBy: sanitizeId(asset.uploadedBy),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaLibrary/${id}`);
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaLibrary', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaLibrary/${id}`);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleAdmin(uid: string, role: UserRole): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchActivityLogs(): Promise<ActivityLog[]> {
  try {
    const q = query(collection(db, 'activityLogs'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as ActivityLog), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}

export async function logActivity(
  actorUid: string,
  actorName: string,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): Promise<void> {
  if (!actorUid) return;
  const id = generateId('log');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      id,
      actorUid: sanitizeId(actorUid),
      actorName: clampString(actorName, 120),
      action: clampString(action, 80),
      entityType: clampString(entityType, 60),
      entityId: clampString(entityId, 128),
      summary: clampString(summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging must not disrupt primary UX if user is a customer
  }
}

// Seed Sample Catalog

export async function publishSampleCatalogToFirestore(
  actorUid: string,
  actorName: string
): Promise<void> {
  try {
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'siteSettings', 'default'), {
      ...SAMPLE_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    SAMPLE_PROPERTIES.slice(0, 6).forEach((prop) => {
      batch1.set(doc(db, 'properties', prop.id), {
        ...prop,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch1.commit();

    if (SAMPLE_PROPERTIES.length > 6) {
      const batchProps2 = writeBatch(db);
      SAMPLE_PROPERTIES.slice(6, 12).forEach((prop) => {
        batchProps2.set(doc(db, 'properties', prop.id), {
          ...prop,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batchProps2.commit();
    }

    if (SAMPLE_PROPERTIES.length > 12) {
      const batchProps3 = writeBatch(db);
      SAMPLE_PROPERTIES.slice(12).forEach((prop) => {
        batchProps3.set(doc(db, 'properties', prop.id), {
          ...prop,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batchProps3.commit();
    }

    const batch2 = writeBatch(db);
    SAMPLE_AGENTS.forEach((ag) => {
      batch2.set(doc(db, 'agents', ag.id), {
        ...ag,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SAMPLE_CATEGORIES.forEach((cat) => {
      batch2.set(doc(db, 'categories', cat.id), cat);
    });
    await batch2.commit();

    const batch3 = writeBatch(db);
    SAMPLE_LOCATIONS.forEach((loc) => {
      batch3.set(doc(db, 'locations', loc.id), loc);
    });
    SAMPLE_TESTIMONIALS.forEach((test) => {
      batch3.set(doc(db, 'testimonials', test.id), test);
    });
    SAMPLE_NAV_ITEMS.forEach((nav) => {
      batch3.set(doc(db, 'navigationMenus', nav.id), nav);
    });
    await batch3.commit();

    const batch4 = writeBatch(db);
    SAMPLE_HOMEPAGE_SECTIONS.forEach((sec) => {
      batch4.set(doc(db, 'homepageSections', sec.id), {
        ...sec,
        updatedAt: serverTimestamp(),
      });
    });
    SAMPLE_PAGES.forEach((pg) => {
      batch4.set(doc(db, 'pages', pg.id), {
        ...pg,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch4.commit();

    const batch5 = writeBatch(db);
    SAMPLE_MEDIA_ASSETS.forEach((asset) => {
      batch5.set(doc(db, 'mediaLibrary', asset.id), {
        ...asset,
        uploadedBy: sanitizeId(actorUid),
        createdAt: serverTimestamp(),
      });
    });
    await batch5.commit();

    await logActivity(
      actorUid,
      actorName,
      'SEED_CATALOG',
      'system',
      'sample_catalog',
      'Initialized Ethiopian real estate sample portfolio & CMS configuration to Firestore'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sample_catalog');
  }
}

export type UserRole = 'customer' | 'agent' | 'admin';
export type CurrencyCode = 'ETB' | 'USD' | 'EUR';
export type AllCurrencyCode = CurrencyCode | 'GBP' | 'AED';
export type ListingType = 'buy' | 'rent' | 'commercial';
export type PropertyStatus = 'draft' | 'published' | 'sold' | 'rented' | 'archived';
export type FurnishedStatus = 'furnished' | 'semi-furnished' | 'unfurnished';
export type ModelPreset = 'villa' | 'penthouse' | 'estate' | 'commercial';

export type HomepageSectionType =
  | 'hero'
  | 'propertyGrid'
  | 'propertyCarousel'
  | 'imageAndText'
  | 'statistics'
  | 'testimonials'
  | 'agentProfiles'
  | 'locationGrid'
  | 'callToAction'
  | 'newsletter'
  | 'customContent';

export type BackgroundTone = 'ivory' | 'navy' | 'white' | 'charcoal';

export const FIELD_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  TITLE_MAX: 160,
  DESCRIPTION_MAX: 5000,
  SHORT_TEXT_MAX: 120,
  URL_MAX: 600,
  ARRAY_MAX: 30,
  PRICE_MAX: 5000000000,
} as const;

export interface ExchangeRatesConfig {
  etbPerUsd: number;
  etbPerEur: number;
  mode?: 'live' | 'manual';
  sourceLabel?: string;
  updatedDate?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  phone?: string;
  role: UserRole;
  preferredCurrency?: AllCurrencyCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Property {
  id: string;
  reference: string;
  title: string;
  description: string;
  price: number;
  currency: AllCurrencyCode;
  listingType: ListingType;
  propertyType: string;
  category: string;
  city: string;
  neighborhood: string;
  address: string;
  lat?: number;
  lng?: number;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  parking: number;
  furnished: FurnishedStatus;
  amenities: string[];
  features: string[];
  nearbyFacilities?: string[];
  mainImageUrl: string;
  galleryUrls: string[];
  videoUrl?: string;
  virtualTourUrl?: string;
  floorPlanUrl?: string;
  imageCaptions?: string[];
  agentId: string;
  agentUid: string;
  status: PropertyStatus;
  featured: boolean;
  verified: boolean;
  isSample: boolean;
  viewsCount: number;
  modelPreset: ModelPreset;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Agent {
  id: string;
  uid: string;
  name: string;
  title: string;
  bio: string;
  email: string;
  phone: string;
  photoUrl: string;
  specialties: string[];
  languages: string[];
  city: string;
  active: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  order: number;
  visible: boolean;
}

export interface LocationItem {
  id: string;
  city: string;
  country: string;
  neighborhood?: string;
  summary: string;
  imageUrl: string;
  featured: boolean;
  order: number;
}

export interface Inquiry {
  id: string;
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
  status: 'new' | 'replied' | 'closed';
  agentNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ViewingRequest {
  id: string;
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
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Favorite {
  id: string;
  userId: string;
  propertyId: string;
  createdAt?: unknown;
}

export interface CmsPageSection {
  id: string;
  heading: string;
  body: string;
  imageUrl?: string;
  layout?: 'text-only' | 'image-left' | 'image-right';
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  description: string;
  heroImageUrl?: string;
  sections: CmsPageSection[];
  status: 'draft' | 'published';
  visibility: 'public' | 'private';
  seoTitle: string;
  seoDescription: string;
  ogImageUrl?: string;
  noIndex: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HomepageSection {
  id: string;
  type: HomepageSectionType;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  body?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaLink?: string;
  backgroundTone: BackgroundTone;
  maxItems?: number;
  order: number;
  visible: boolean;
  updatedAt?: unknown;
}

export interface NavigationMenuItem {
  id: string;
  label: string;
  href: string;
  location: 'header' | 'footer';
  order: number;
  visible: boolean;
}

export interface SiteSettings {
  id: string;
  brandName: string;
  tagline: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor?: string;
  accentColor?: string;
  headingFont?: string;
  bodyFont?: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImageUrl: string;
  hero3DEnabled: boolean;
  showHeroSearch: boolean;
  promoBannerText?: string;
  promoBannerVisible?: boolean;
  contactEmail: string;
  contactPhone: string;
  officeAddress?: string;
  footerDescription?: string;
  socialLinks?: {
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  exchangeRates?: ExchangeRatesConfig;
  seoDefaultTitle?: string;
  seoDefaultDescription?: string;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  authorName: string;
  authorRole: string;
  location?: string;
  quote: string;
  published: boolean;
  isSample: boolean;
  order: number;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  altText: string;
  collection: string;
  uploadedBy: string;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export interface SearchFilters {
  query: string;
  listingType: 'all' | ListingType;
  propertyType: string;
  category: string;
  city: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  bathrooms: string;
  minArea: string;
  furnished: 'all' | FurnishedStatus;
  amenities: string[];
  status: 'all' | 'published' | 'sold' | 'rented';
  sortBy: 'newest' | 'price-asc' | 'price-desc' | 'most-viewed';
}

export type AppView =
  | { type: 'home' }
  | { type: 'explore'; initialFilters?: Partial<SearchFilters> }
  | { type: 'property'; propertyId: string }
  | { type: 'agents' }
  | { type: 'page'; slug: string }
  | { type: 'account'; tab?: 'profile' | 'favorites' | 'inquiries' | 'viewings' }
  | { type: 'admin'; tab?: string };

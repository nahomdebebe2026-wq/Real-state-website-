import React, { lazy, Suspense, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Box,
  Calendar,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Heart,
  Info,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Navigation,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { useAuth } from '../../context/AuthContext';
import { formatPrice, sanitizeSafeUrl } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';
import { InteractiveFloorPlan } from '../common/InteractiveFloorPlan';
import { InteractiveMap } from '../common/InteractiveMap';
import { PropertyCard } from './PropertyCard';
import { createInquiry, createViewingRequest } from '../../services/firestoreService';

const Property3DViewer = lazy(() =>
  import('../three/Property3DViewer').then((m) => ({ default: m.Property3DViewer }))
);

export function PropertyDetailPage({ propertyId }: { propertyId: string }) {
  const {
    properties,
    agents,
    navigate,
    displayCurrency,
    exchangeRates,
    favoriteIds,
    toggleFavorite,
    showToast,
    refreshUserData,
  } = usePlatform();
  const { firebaseUser, userProfile, setAuthModalOpen } = useAuth();

  const property = properties.find((p) => p.id === propertyId);
  const agent = agents.find((a) => a.id === property?.agentId) || agents[0];

  const [activeMediaTab, setActiveMediaTab] = useState<'gallery' | '3d' | 'floorplan' | 'tour' | 'map'>('gallery');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [contactTab, setContactTab] = useState<'inquiry' | 'viewing'>('inquiry');
  const [name, setName] = useState(userProfile?.displayName || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [message, setMessage] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-18');
  const [preferredTime, setPreferredTime] = useState('11:00');
  const [viewingMode, setViewingMode] = useState<'in-person' | 'private-video'>('in-person');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setName((prev) => prev || userProfile.displayName);
      setEmail((prev) => prev || userProfile.email);
      setPhone((prev) => prev || userProfile.phone || '');
    }
  }, [userProfile]);

  useEffect(() => {
    setSelectedImageIdx(0);
    setActiveMediaTab('gallery');
    setSubmittedNotice(null);
  }, [propertyId]);

  if (!property) {
    return (
      <div className="pt-32 pb-24 max-w-4xl mx-auto px-6 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#0D2B22] mb-3">Property Not Found</h1>
        <p className="text-sm text-[#646873] mb-6">This listing may have been archived or removed.</p>
        <button
          type="button"
          onClick={() => navigate({ type: 'explore' })}
          className="px-6 py-3 rounded-full bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  const gallery = Array.from(new Set([property.mainImageUrl, ...(property.galleryUrls || [])]))
    .map((url) => sanitizeSafeUrl(url, { allowRelativeAsset: true }))
    .filter(Boolean);
  const safeVirtualTourUrl = sanitizeSafeUrl(property.virtualTourUrl);
  const isFav = favoriteIds.has(property.id);
  const similarProperties = properties
    .filter((p) => p.id !== property.id && (p.category === property.category || p.city === property.city))
    .slice(0, 3);

  const etbPriceFormatted = formatPrice(
    property.price,
    property.currency,
    'ETB',
    property.listingType,
    exchangeRates
  );
  const usdPriceFormatted = formatPrice(
    property.price,
    property.currency,
    'USD',
    property.listingType,
    exchangeRates
  );
  const eurPriceFormatted = formatPrice(
    property.price,
    property.currency,
    'EUR',
    property.listingType,
    exchangeRates
  );

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: property.title, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Property link copied to clipboard.', 'success');
    } catch {
      showToast('Share URL ready in your browser address bar.', 'info');
    }
  };

  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setAuthModalOpen(true);
      showToast('Please sign in with Google to send a verified inquiry or viewing request.', 'info');
      return;
    }

    setSubmitting(true);
    setSubmittedNotice(null);
    try {
      if (contactTab === 'inquiry') {
        if (message.trim().length < 5) {
          showToast('Please enter a message of at least 5 characters.', 'error');
          setSubmitting(false);
          return;
        }
        await createInquiry({
          propertyId: property.id,
          propertyTitle: property.title,
          propertyReference: property.reference,
          userId: firebaseUser.uid,
          agentId: property.agentId,
          agentUid: property.agentUid,
          customerName: name || firebaseUser.displayName || 'Client',
          customerEmail: email || firebaseUser.email || '',
          customerPhone: phone,
          message,
        });
        setMessage('');
        setSubmittedNotice('Your inquiry has been saved and routed to the assigned advisor.');
        showToast('Inquiry submitted successfully.', 'success');
      } else {
        await createViewingRequest({
          propertyId: property.id,
          propertyTitle: property.title,
          userId: firebaseUser.uid,
          agentId: property.agentId,
          agentUid: property.agentUid,
          customerName: name || firebaseUser.displayName || 'Client',
          customerEmail: email || firebaseUser.email || '',
          customerPhone: phone,
          preferredDate,
          preferredTime,
          viewingMode,
          notes: message,
        });
        setMessage('');
        setSubmittedNotice(`Viewing request recorded for ${preferredDate} at ${preferredTime}. Track status in My Account.`);
        showToast('Viewing request submitted.', 'success');
      }
      await refreshUserData();
    } catch (error) {
      console.error(error);
      showToast('Unable to submit request. Ensure you are viewing a published Firestore listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-24 pb-24 bg-[#F8F5EE] min-h-screen">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[#DDD4C4]">
          <button
            type="button"
            onClick={() => navigate({ type: 'explore' })}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D2B22] hover:text-[#B65B3A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Ethiopian Marketplace</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void toggleFavorite(property.id)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#DDD4C4] text-xs font-semibold text-[#0D2B22] hover:border-[#C89D46] cursor-pointer"
            >
              <Heart className="w-4 h-4" fill={isFav ? '#B65B3A' : 'none'} color={isFav ? '#B65B3A' : '#0D2B22'} />
              <span>{isFav ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#DDD4C4] text-xs font-semibold text-[#0D2B22] hover:border-[#C89D46] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setActiveMediaTab('gallery')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
              activeMediaTab === 'gallery'
                ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
            }`}
          >
            Photography ({gallery.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveMediaTab('3d')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
              activeMediaTab === '3d'
                ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
            }`}
          >
            <Box className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>3D Architectural Model</span>
          </button>
          {property.floorPlanUrl && (
            <button
              type="button"
              onClick={() => setActiveMediaTab('floorplan')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
                activeMediaTab === 'floorplan'
                  ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                  : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#C89D46]" />
              <span>Floor Plan</span>
            </button>
          )}
          {safeVirtualTourUrl && (
            <button
              type="button"
              onClick={() => setActiveMediaTab('tour')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
                activeMediaTab === 'tour'
                  ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                  : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-[#C89D46]" />
              <span>360° Virtual Tour</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMediaTab('map')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer border ${
              activeMediaTab === 'map'
                ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>Schematic Demo Map</span>
          </button>
        </div>

        <div className="mb-10">
          {activeMediaTab === 'gallery' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div
                onClick={() => setLightboxOpen(true)}
                className="lg:col-span-9 relative h-[340px] sm:h-[500px] rounded-tl-[88px] rounded-br-[44px] rounded-tr-3xl rounded-bl-3xl bg-[#0D2B22] overflow-hidden cursor-pointer group border border-[#DDD4C4]"
              >
                <SafeImage
                  src={gallery[selectedImageIdx]}
                  alt={property.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  fallbackTitle={property.title}
                />
                <span className="absolute bottom-4 right-4 rounded-full bg-[#081C15]/90 text-white px-4 py-1.5 text-xs inline-flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-[#C89D46]" />
                  Fullscreen Viewer
                </span>
              </div>
              <div className="lg:col-span-3 grid grid-cols-3 lg:grid-cols-1 gap-3 max-h-[500px] overflow-y-auto">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}_${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative h-24 sm:h-36 lg:h-[158px] rounded-2xl overflow-hidden border cursor-pointer ${
                      selectedImageIdx === idx
                        ? 'border-[#C89D46] ring-2 ring-[#C89D46]/40'
                        : 'border-[#DDD4C4] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={imgUrl} alt={`${property.title} view ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeMediaTab === '3d' && (
            <Suspense
              fallback={
                <div className="h-[460px] rounded-2xl bg-[#0D2B22] text-white border border-[#DDD4C4] flex items-center justify-center text-xs tracking-wider uppercase">
                  Loading 3D Architectural Model...
                </div>
              }
            >
              <Property3DViewer preset={property.modelPreset || 'villa'} propertyTitle={property.title} />
            </Suspense>
          )}

          {activeMediaTab === 'floorplan' && (
            <InteractiveFloorPlan
              preset={property.modelPreset || 'villa'}
              areaSqm={property.areaSqm}
              title={property.title}
              customFloorPlanUrl={property.floorPlanUrl}
            />
          )}

          {activeMediaTab === 'tour' && safeVirtualTourUrl && (
            <div className="rounded-3xl bg-[#0D2B22] text-white border border-[#DDD4C4] p-10 text-center">
              <Compass className="w-10 h-10 text-[#C89D46] mx-auto mb-3" />
              <h3 className="font-display text-2xl font-semibold mb-2">Interactive Virtual Tour Link</h3>
              <p className="text-sm text-white/75 max-w-lg mx-auto mb-6">
                Open the external 360-degree architectural walkthrough configured for this listing.
              </p>
              <a
                href={safeVirtualTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C89D46] text-[#081C15] text-xs font-semibold"
              >
                <span>Launch Virtual Tour</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          {activeMediaTab === 'map' && (
            <InteractiveMap
              properties={[property]}
              displayCurrency={displayCurrency}
              exchangeRates={exchangeRates}
              onSelectProperty={() => {}}
              heightClass="h-[460px]"
            />
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-3xl border border-[#DDD4C4] p-6 sm:p-8">
              <div className="mb-4 rounded-2xl bg-[#F8F5EE] border border-[#C89D46]/55 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-[0.12em] text-[#B65B3A]">
                  DEMO PROPERTY — FICTIONAL SAMPLE
                </span>
                <span className="text-[#4A4F5A]">
                  All prices, locations, specs, and availability indicators are fictional demonstration examples only.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#646873] mb-3">
                <span className="font-semibold text-[#0D2B22] uppercase tracking-wider">
                  {property.listingType === 'buy'
                    ? 'Sale Showcase'
                    : property.listingType === 'rent'
                    ? 'Rental Showcase'
                    : 'Commercial & Investment Showcase'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{property.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-data">Ref {property.reference}</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E0D3]">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0D2B22] mb-2">
                    {property.title}
                  </h1>
                  <p className="text-sm text-[#4A4F5A] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C89D46]" />
                    <span>
                      {property.neighborhood ? `${property.neighborhood} · ` : ''}
                      {property.city} · {property.address || 'Demo Address — Not a Real Location'}
                    </span>
                  </p>
                </div>
                <div className="sm:text-right shrink-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">
                    Demonstration Price ({displayCurrency})
                  </p>
                  <p className="font-mono-data text-2xl sm:text-3xl font-semibold text-[#0D2B22]">
                    {formatPrice(
                      property.price,
                      property.currency,
                      displayCurrency,
                      property.listingType,
                      exchangeRates
                    )}
                  </p>
                </div>
              </div>

              <div className="my-5 rounded-2xl bg-[#F8F5EE] border border-[#E7E0D3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#1B1E1D]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D2B22]">
                    <Info className="w-3.5 h-3.5 text-[#B65B3A]" />
                    <span>Demo ETB Base:</span>
                    <span className="font-mono-data">{etbPriceFormatted}</span>
                  </span>
                  <span aria-hidden="true" className="text-[#DDD4C4]">
                    |
                  </span>
                  <span className="text-[#4A4F5A]">
                    Illustrative USD: <strong className="font-mono-data text-[#0D2B22]">{usdPriceFormatted}</strong>
                  </span>
                  <span className="text-[#4A4F5A]">
                    Illustrative EUR: <strong className="font-mono-data text-[#0D2B22]">{eurPriceFormatted}</strong>
                  </span>
                </div>
                <span className="text-[11px] text-[#646873] shrink-0">
                  Illustrative Demo Rate (Not Live or Verified)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 tabular-nums">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">Bedrooms</p>
                  <p className="text-base font-semibold text-[#0D2B22] mt-1 inline-flex items-center gap-1.5">
                    <BedDouble className="w-4 h-4 text-[#C89D46]" />
                    {property.bedrooms}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">Bathrooms</p>
                  <p className="text-base font-semibold text-[#0D2B22] mt-1 inline-flex items-center gap-1.5">
                    <Bath className="w-4 h-4 text-[#C89D46]" />
                    {property.bathrooms}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">Area</p>
                  <p className="text-base font-semibold font-mono-data text-[#0D2B22] mt-1">
                    {property.areaSqm} m²
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">Parking</p>
                  <p className="text-base font-semibold text-[#0D2B22] mt-1 inline-flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#C89D46]" />
                    {property.parking}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#646873]">Furnishing</p>
                  <p className="text-base font-semibold text-[#0D2B22] mt-1 capitalize">
                    {property.furnished}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#DDD4C4] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0D2B22] mb-3">
                  Architectural Overview
                </h2>
                <p className="text-base text-[#4A4F5A] leading-relaxed whitespace-pre-line">
                  {property.description}
                </p>
              </div>

              {property.features.length > 0 && (
                <div className="pt-6 border-t border-[#E7E0D3]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B65B3A] mb-4">
                    Key Specifications
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {property.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-[#1B1E1D]">
                        <CheckCircle2 className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {property.nearbyFacilities && property.nearbyFacilities.length > 0 && (
                <div className="pt-6 border-t border-[#E7E0D3]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B65B3A] mb-4">
                    Nearby Facilities & Ethiopian Connectivity
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {property.nearbyFacilities.map((fac) => (
                      <li
                        key={fac}
                        className="flex items-start gap-2.5 text-sm text-[#1B1E1D] bg-[#F8F5EE] border border-[#E7E0D3] rounded-xl px-3.5 py-2.5"
                      >
                        <Navigation className="w-4 h-4 text-[#0D2B22] shrink-0 mt-0.5" />
                        <span>{fac}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {property.amenities.length > 0 && (
                <div className="pt-6 border-t border-[#E7E0D3]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B65B3A] mb-4">
                    Amenities & Utilities
                  </h3>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#4A4F5A]">
                    {property.amenities.map((am, idx) => (
                      <span key={am} className="inline-flex items-center gap-2">
                        {idx > 0 && (
                          <span className="text-[#C89D46]" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>{am}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {agent && (
              <div className="bg-white rounded-3xl border border-[#DDD4C4] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="w-20 h-24 rounded-t-full rounded-b-xl overflow-hidden shrink-0 border border-[#DDD4C4]">
                  <SafeImage src={agent.photoUrl} alt={agent.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider text-[#B65B3A] font-semibold">
                    Sample Advisor Profile
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#0D2B22]">{agent.name}</h3>
                  <p className="text-xs text-[#646873] mb-2">{agent.title}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A4F5A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#C89D46]" />
                      nahomdebebe2026@gmail.com
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#C89D46]" />
                      0000000000
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside
            id="inquiry-panel"
            className="lg:col-span-4 lg:sticky lg:top-24 bg-white rounded-3xl border border-[#DDD4C4] p-6 shadow-sm"
          >
            <div className="grid grid-cols-2 border-b border-[#E7E0D3] mb-5">
              <button
                type="button"
                onClick={() => {
                  setContactTab('inquiry');
                  setSubmittedNotice(null);
                }}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider cursor-pointer border-b-2 ${
                  contactTab === 'inquiry'
                    ? 'border-[#C89D46] text-[#0D2B22]'
                    : 'border-transparent text-[#646873]'
                }`}
              >
                Inquire
              </button>
              <button
                type="button"
                onClick={() => {
                  setContactTab('viewing');
                  setSubmittedNotice(null);
                }}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider cursor-pointer border-b-2 ${
                  contactTab === 'viewing'
                    ? 'border-[#C89D46] text-[#0D2B22]'
                    : 'border-transparent text-[#646873]'
                }`}
              >
                Request Viewing
              </button>
            </div>

            {submittedNotice ? (
              <div className="p-4 rounded-2xl bg-[#F8F5EE] border border-[#C89D46] text-sm text-[#0D2B22] space-y-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#C89D46] shrink-0 mt-0.5" />
                  <p>{submittedNotice}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'account', tab: contactTab === 'inquiry' ? 'inquiries' : 'viewings' })}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Track in My Account
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitContact} className="space-y-4">
                <p className="text-[11px] leading-relaxed text-[#4A4F5A] bg-[#F8F5EE] border border-[#E7E0D3] rounded-xl p-3">
                  Demo Form Notice: Submissions test account workflow storage only and do not contact real property owners or reserve real properties.
                </p>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nahomdebebe2026@gmail.com"
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0000000000"
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                  />
                </div>

                {contactTab === 'viewing' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                          Date
                        </label>
                        <input
                          type="date"
                          required
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-xs font-mono-data"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                          Time
                        </label>
                        <input
                          type="time"
                          required
                          value={preferredTime}
                          onChange={(e) => setPreferredTime(e.target.value)}
                          className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-xs font-mono-data"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                        Viewing Format
                      </label>
                      <select
                        value={viewingMode}
                        onChange={(e) => setViewingMode(e.target.value as 'in-person' | 'private-video')}
                        className="w-full rounded-xl px-3 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                      >
                        <option value="in-person">Demo In-Person Workflow</option>
                        <option value="private-video">Demo Video Walkthrough Workflow</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1">
                    {contactTab === 'inquiry' ? 'Message' : 'Notes (Optional)'}
                  </label>
                  <textarea
                    rows={3}
                    required={contactTab === 'inquiry'}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      contactTab === 'inquiry'
                        ? `Test demo inquiry workflow for ${property.reference}.`
                        : 'Optional demonstration notes...'
                    }
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#0D2B22] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#164234] transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {contactTab === 'viewing' ? (
                    <Calendar className="w-4 h-4 text-[#C89D46]" />
                  ) : (
                    <Mail className="w-4 h-4 text-[#C89D46]" />
                  )}
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : !firebaseUser
                      ? 'Sign In & Test Demo Workflow'
                      : contactTab === 'inquiry'
                      ? 'Submit Demo Inquiry'
                      : 'Submit Demo Viewing Request'}
                  </span>
                </button>
              </form>
            )}
          </aside>
        </div>

        {similarProperties.length > 0 && (
          <section className="mt-20 pt-12 border-t border-[#DDD4C4]">
            <h2 className="font-display text-3xl font-semibold text-[#0D2B22] mb-8">
              Comparable Ethiopian Properties
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {similarProperties.map((p, idx) => (
                <PropertyCard key={p.id} property={p} variant={idx === 1 ? 'arched' : 'default'} />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0D2B22] text-white px-4 py-3 border-t border-white/15 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono-data text-sm font-semibold truncate">
            {formatPrice(property.price, property.currency, displayCurrency, property.listingType, exchangeRates)}
          </p>
          <p className="text-[11px] text-white/75 truncate">
            {property.neighborhood}, {property.city}
          </p>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('inquiry-panel')?.scrollIntoView({ behavior: 'smooth' })}
          className="px-4 py-2 rounded-full bg-[#C89D46] text-[#081C15] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          Contact Advisor
        </button>
      </div>

      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-[#081C15]/95 flex flex-col justify-between p-6">
          <div className="flex items-center justify-between text-white">
            <span className="text-xs font-mono-data">
              {selectedImageIdx + 1} / {gallery.length} · {property.title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="p-2 text-white hover:text-[#C89D46] cursor-pointer"
              aria-label="Close fullscreen gallery"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center relative max-h-[80vh]">
            <button
              type="button"
              onClick={() => setSelectedImageIdx((i) => (i - 1 + gallery.length) % gallery.length)}
              className="absolute left-2 p-3 rounded-full bg-black/50 text-white hover:bg-[#C89D46] hover:text-[#081C15] cursor-pointer"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <img
              src={gallery[selectedImageIdx]}
              alt={property.title}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded-xl"
            />
            <button
              type="button"
              onClick={() => setSelectedImageIdx((i) => (i + 1) % gallery.length)}
              className="absolute right-2 p-3 rounded-full bg-black/50 text-white hover:bg-[#C89D46] hover:text-[#081C15] cursor-pointer"
              aria-label="Next photo"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          {property.imageCaptions?.[selectedImageIdx] && (
            <p className="text-center text-xs text-white/80 mt-2">{property.imageCaptions[selectedImageIdx]}</p>
          )}
        </div>
      )}
    </div>
  );
}

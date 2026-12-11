import { useEffect, useMemo, useState } from 'react';
import {
  Grid,
  Info,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { FurnishedStatus, ListingType, SearchFilters } from '../../types';
import { PropertyCard } from './PropertyCard';
import { InteractiveMap } from '../common/InteractiveMap';
import { convertCurrencyAmount } from '../../services/exchangeRateService';

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  listingType: 'all',
  propertyType: '',
  category: '',
  city: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  bathrooms: '',
  minArea: '',
  furnished: 'all',
  amenities: [],
  status: 'all',
  sortBy: 'newest',
};

const QUICK_ETHIOPIAN_DISTRICTS = [
  'Demo Location 01',
  'Demo Location 02',
  'Demo Location 03',
  'Demo Location 04',
  'Demo Location 05',
  'Demo Location 06',
  'Addis Ababa',
  'Hawassa',
  'Bishoftu',
  'Bahir Dar',
  'Adama',
];

const ALL_AMENITIES = [
  'Courtyard Garden',
  'Backup Generator',
  'Water Reservoir',
  '24/7 Gate Security',
  '24/7 Concierge',
  'Terrace',
  'Private Garden',
  'Solar Water Heater',
  'High-Speed Fiber',
  'Lakefront View',
  'Crater Lake Vista',
];

export function SearchExplorePage({ initialFilters }: { initialFilters?: Partial<SearchFilters> }) {
  const { properties, categories, loadingCatalog, displayCurrency, exchangeRates, navigate } = usePlatform();

  const [filters, setFilters] = useState<SearchFilters>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 6;

  useEffect(() => {
    setFilters({ ...DEFAULT_FILTERS, ...initialFilters });
    setPage(1);
  }, [initialFilters]);

  const uniqueCities = useMemo(
    () => Array.from(new Set(properties.map((p) => p.city))).sort(),
    [properties]
  );

  const uniqueTypes = useMemo(
    () => Array.from(new Set(properties.map((p) => p.propertyType))).sort(),
    [properties]
  );

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minP = filters.minPrice ? Number(filters.minPrice) : null;
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;
    const minBeds = filters.bedrooms ? Number(filters.bedrooms) : null;
    const minBaths = filters.bathrooms ? Number(filters.bathrooms) : null;
    const minArea = filters.minArea ? Number(filters.minArea) : null;

    const result = properties.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.city} ${p.neighborhood} ${p.reference} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.listingType !== 'all' && p.listingType !== filters.listingType) return false;
      if (filters.propertyType && p.propertyType !== filters.propertyType) return false;
      if (filters.category && p.category !== filters.category) return false;
      if (filters.city && p.city !== filters.city) return false;

      if (minP !== null || maxP !== null) {
        const convertedPrice = convertCurrencyAmount(p.price, p.currency, displayCurrency, exchangeRates);
        if (minP !== null && convertedPrice < minP) return false;
        if (maxP !== null && convertedPrice > maxP) return false;
      }

      if (minBeds !== null && p.bedrooms < minBeds) return false;
      if (minBaths !== null && p.bathrooms < minBaths) return false;
      if (minArea !== null && p.areaSqm < minArea) return false;
      if (filters.furnished !== 'all' && p.furnished !== filters.furnished) return false;
      if (filters.status !== 'all' && p.status !== filters.status) return false;
      if (filters.amenities.length > 0) {
        const hasAll = filters.amenities.every((am) => p.amenities.includes(am));
        if (!hasAll) return false;
      }
      return true;
    });

    if (filters.sortBy === 'price-asc') {
      return [...result].sort(
        (a, b) =>
          convertCurrencyAmount(a.price, a.currency, 'ETB', exchangeRates) -
          convertCurrencyAmount(b.price, b.currency, 'ETB', exchangeRates)
      );
    }
    if (filters.sortBy === 'price-desc') {
      return [...result].sort(
        (a, b) =>
          convertCurrencyAmount(b.price, b.currency, 'ETB', exchangeRates) -
          convertCurrencyAmount(a.price, a.currency, 'ETB', exchangeRates)
      );
    }
    if (filters.sortBy === 'most-viewed') {
      return [...result].sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
    }
    return result;
  }, [properties, filters, displayCurrency, exchangeRates]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedProperties = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleAmenity = (amenity: string) => {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const activeChips: { label: string; onClear: () => void }[] = [];
  if (filters.query)
    activeChips.push({
      label: `Area/Query: "${filters.query}"`,
      onClear: () => setFilters((f) => ({ ...f, query: '' })),
    });
  if (filters.listingType !== 'all')
    activeChips.push({
      label: `Intent: ${filters.listingType}`,
      onClear: () => setFilters((f) => ({ ...f, listingType: 'all' })),
    });
  if (filters.city)
    activeChips.push({ label: `City: ${filters.city}`, onClear: () => setFilters((f) => ({ ...f, city: '' })) });
  if (filters.category)
    activeChips.push({
      label: `Category: ${filters.category}`,
      onClear: () => setFilters((f) => ({ ...f, category: '' })),
    });
  if (filters.propertyType)
    activeChips.push({
      label: `Style: ${filters.propertyType}`,
      onClear: () => setFilters((f) => ({ ...f, propertyType: '' })),
    });
  if (filters.minPrice)
    activeChips.push({
      label: `Min: ${displayCurrency} ${Number(filters.minPrice).toLocaleString()}`,
      onClear: () => setFilters((f) => ({ ...f, minPrice: '' })),
    });
  if (filters.maxPrice)
    activeChips.push({
      label: `Max: ${displayCurrency} ${Number(filters.maxPrice).toLocaleString()}`,
      onClear: () => setFilters((f) => ({ ...f, maxPrice: '' })),
    });
  if (filters.bedrooms)
    activeChips.push({ label: `${filters.bedrooms}+ Beds`, onClear: () => setFilters((f) => ({ ...f, bedrooms: '' })) });
  if (filters.bathrooms)
    activeChips.push({ label: `${filters.bathrooms}+ Baths`, onClear: () => setFilters((f) => ({ ...f, bathrooms: '' })) });
  if (filters.minArea)
    activeChips.push({ label: `${filters.minArea}+ m²`, onClear: () => setFilters((f) => ({ ...f, minArea: '' })) });
  if (filters.furnished !== 'all')
    activeChips.push({
      label: `Furnished: ${filters.furnished}`,
      onClear: () => setFilters((f) => ({ ...f, furnished: 'all' })),
    });
  if (filters.status !== 'all')
    activeChips.push({ label: `Status: ${filters.status}`, onClear: () => setFilters((f) => ({ ...f, status: 'all' })) });
  filters.amenities.forEach((am) => activeChips.push({ label: am, onClear: () => toggleAmenity(am) }));

  const FilterPanel = (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-2">
          Search Location, Title or Ref
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#646873] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, query: e.target.value }));
            }}
            placeholder="Demo Location 01, ETH-DEMO-01..."
            className="w-full rounded-xl pl-9 pr-3 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm outline-none focus:border-[#C89D46]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-2">
          Transaction Intent
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {(['all', 'buy', 'rent', 'commercial'] as ('all' | ListingType)[]).map((lt) => (
            <button
              key={lt}
              type="button"
              onClick={() => {
                setPage(1);
                setFilters((f) => ({ ...f, listingType: lt }));
              }}
              className={`py-2 rounded-xl text-xs font-medium capitalize cursor-pointer border transition-colors ${
                filters.listingType === lt
                  ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                  : 'bg-white text-[#1B1E1D] border-[#DDD4C4] hover:border-[#0D2B22]'
              }`}
            >
              {lt === 'all' ? 'All' : lt === 'commercial' ? 'Investment / Comm.' : lt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Ethiopian City
          </label>
          <select
            value={filters.city}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, city: e.target.value }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="">All Ethiopian Cities</option>
            {uniqueCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, category: e.target.value }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Building Style
          </label>
          <select
            value={filters.propertyType}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, propertyType: e.target.value }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="">All Building Types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
          Price Range ({displayCurrency})
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={filters.minPrice}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, minPrice: e.target.value }));
            }}
            placeholder={`Min (${displayCurrency})`}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm font-mono-data"
          />
          <input
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, maxPrice: e.target.value }));
            }}
            placeholder={`Max (${displayCurrency})`}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm font-mono-data"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Min Beds
          </label>
          <select
            value={filters.bedrooms}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, bedrooms: e.target.value }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Min Baths
          </label>
          <select
            value={filters.bathrooms}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, bathrooms: e.target.value }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Min Area (m²)
          </label>
          <input
            type="number"
            min={0}
            value={filters.minArea}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, minArea: e.target.value }));
            }}
            placeholder="e.g. 220"
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm font-mono-data"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
            Furnished
          </label>
          <select
            value={filters.furnished}
            onChange={(e) => {
              setPage(1);
              setFilters((f) => ({ ...f, furnished: e.target.value as 'all' | FurnishedStatus }));
            }}
            className="w-full rounded-xl px-3 py-2 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
          >
            <option value="all">Any</option>
            <option value="furnished">Furnished</option>
            <option value="semi-furnished">Semi-Furnished</option>
            <option value="unfurnished">Unfurnished</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-2">
          Features & Amenities
        </label>
        <div className="flex flex-wrap gap-1.5">
          {ALL_AMENITIES.map((am) => {
            const active = filters.amenities.includes(am);
            return (
              <button
                key={am}
                type="button"
                onClick={() => toggleAmenity(am)}
                className={`px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                    : 'bg-[#F8F5EE] text-[#4A4F5A] border-[#DDD4C4] hover:border-[#0D2B22]'
                }`}
              >
                {am}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2.5 rounded-full border border-[#0D2B22] text-[#0D2B22] text-xs font-semibold hover:bg-[#0D2B22] hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Clear All Filters</span>
      </button>
    </div>
  );

  return (
    <div className="pt-24 pb-20 min-h-screen bg-[#F8F5EE]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
        <div className="pb-6 border-b border-[#DDD4C4] mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
              DEMO PROPERTY — FICTIONAL SAMPLE CATALOG
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0D2B22]">
              Explore Fictional Ethiopian Demo Listings
            </h1>
            <p className="text-sm text-[#646873] mt-1 tabular-nums">
              Showing {filtered.length} {filtered.length === 1 ? 'fictional sample' : 'fictional samples'} · Demonstration pricing in{' '}
              <span className="font-mono-data font-semibold text-[#0D2B22]">{displayCurrency}</span> (not real inventory)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#DDD4C4] text-xs font-semibold text-[#0D2B22] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#C89D46]" />
              <span>Filters</span>
            </button>

            <select
              value={filters.sortBy}
              onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value as SearchFilters['sortBy'] }))}
              aria-label="Sort properties"
              className="px-4 py-2.5 rounded-full bg-white border border-[#DDD4C4] text-xs font-medium text-[#0D2B22] cursor-pointer"
            >
              <option value="newest">Sort: Featured & Newest</option>
              <option value="price-asc">Sort: Lowest Price</option>
              <option value="price-desc">Sort: Highest Price</option>
              <option value="most-viewed">Sort: Most Viewed</option>
            </select>

            <div className="inline-flex rounded-full border border-[#DDD4C4] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-full cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#0D2B22] text-white' : 'text-[#646873]'
                }`}
                aria-label="Grid view"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-full cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#0D2B22] text-white' : 'text-[#646873]'
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-full cursor-pointer ${
                  viewMode === 'map' ? 'bg-[#0D2B22] text-white' : 'text-[#646873]'
                }`}
                aria-label="Ethiopia Map view"
              >
                <MapIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {displayCurrency !== 'ETB' && (
          <div className="mb-6 rounded-2xl bg-[#E7E0D3]/80 border border-[#DDD4C4] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1B1E1D]">
            <span className="inline-flex items-center gap-2">
              <Info className="w-4 h-4 text-[#B65B3A] shrink-0" />
              <span>
                Base demonstration prices are stored in Ethiopian Birr (ETB). {displayCurrency} figures use an illustrative demo rate (not live or verified FX).
              </span>
            </span>
            <span className="font-mono-data text-[#0D2B22] font-semibold">
              Demo Ratio: 1 USD ≈ ETB {exchangeRates.etbPerUsd.toFixed(2)} · 1 EUR ≈ ETB {exchangeRates.etbPerEur.toFixed(2)}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#646873] shrink-0 mr-1">
            Demo Locations:
          </span>
          {QUICK_ETHIOPIAN_DISTRICTS.map((area) => {
            const isSelected =
              filters.query.toLowerCase() === area.toLowerCase() ||
              filters.city.toLowerCase() === area.toLowerCase();
            return (
              <button
                key={area}
                type="button"
                onClick={() => {
                  setPage(1);
                  setFilters((f) => ({
                    ...f,
                    query: isSelected ? '' : area,
                    city: '',
                  }));
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                    : 'bg-white text-[#1B1E1D] border-[#DDD4C4] hover:border-[#C89D46]'
                }`}
              >
                {area}
              </button>
            );
          })}
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DDD4C4] text-xs text-[#0D2B22] hover:border-[#C89D46] cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="w-3.5 h-3.5 text-[#646873]" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#B65B3A] hover:underline ml-2 cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#DDD4C4] rounded-3xl p-6">
            {FilterPanel}
          </aside>

          <div className="lg:col-span-9">
            {loadingCatalog ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-[#DDD4C4] h-96 opacity-60" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white border border-[#DDD4C4] rounded-3xl p-12 text-center">
                <h3 className="font-display text-2xl font-semibold text-[#0D2B22] mb-2">
                  No Properties Match Your Criteria
                </h3>
                <p className="text-sm text-[#646873] mb-6 max-w-md mx-auto">
                  Try clearing location filters, adjusting your {displayCurrency} price range, or exploring all Ethiopian categories.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-6 py-2.5 rounded-full bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : viewMode === 'map' ? (
              <InteractiveMap
                properties={filtered}
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
                onSelectProperty={(id) => navigate({ type: 'property', propertyId: id })}
                heightClass="h-[600px]"
              />
            ) : (
              <>
                <div
                  className={
                    viewMode === 'list'
                      ? 'flex flex-col gap-6'
                      : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'
                  }
                >
                  {pagedProperties.map((prop, idx) => (
                    <PropertyCard
                      key={prop.id}
                      property={prop}
                      layout={viewMode === 'list' ? 'list' : 'grid'}
                      variant={viewMode === 'grid' && idx % 3 === 1 ? 'arched' : 'default'}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-4 py-2 rounded-full bg-white border border-[#DDD4C4] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`w-9 h-9 rounded-full text-xs font-mono-data border cursor-pointer ${
                          page === num
                            ? 'bg-[#0D2B22] text-white border-[#0D2B22]'
                            : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-4 py-2 rounded-full bg-white border border-[#DDD4C4] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#081C15]/65 flex justify-end lg:hidden">
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDD4C4] mb-6">
              <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Filter Properties</h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 text-[#646873] cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="mt-6 w-full py-3 rounded-full bg-[#C89D46] text-[#081C15] text-xs font-semibold cursor-pointer"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

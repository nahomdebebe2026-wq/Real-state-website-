import { ArrowUpRight, Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react';
import { Property } from '../../types';
import { formatPrice } from '../../utils/formatters';
import { usePlatform } from '../../context/PlatformContext';
import { SafeImage } from '../common/SafeImage';

interface PropertyCardProps {
  property: Property;
  layout?: 'grid' | 'list';
  variant?: 'default' | 'featured-spotlight' | 'arched' | 'horizontal';
}

export function PropertyCard({ property, layout = 'grid', variant = 'default' }: PropertyCardProps) {
  const { navigate, displayCurrency, exchangeRates, favoriteIds, toggleFavorite } = usePlatform();
  const isFav = favoriteIds.has(property.id);

  const listingLabel =
    property.listingType === 'buy'
      ? 'Sale Showcase'
      : property.listingType === 'rent'
      ? 'Rental Showcase'
      : 'Commercial Showcase';

  const statusTag =
    property.status === 'sold'
      ? 'Sample Archived'
      : property.status === 'rented'
      ? 'Sample Leased'
      : listingLabel;

  const formattedPrice = formatPrice(
    property.price,
    property.currency,
    displayCurrency,
    property.listingType,
    exchangeRates
  );

  if (variant === 'featured-spotlight') {
    return (
      <article className="property-card-3d group bg-white border border-[#DDD4C4] rounded-3xl overflow-hidden shadow-sm hover:shadow-xl grid grid-cols-1 lg:grid-cols-12">
        <div
          onClick={() => navigate({ type: 'property', propertyId: property.id })}
          className="relative lg:col-span-7 min-h-[340px] lg:min-h-[430px] overflow-hidden cursor-pointer bg-[#0D2B22] p-4 sm:p-6 flex items-stretch"
        >
          <div className="relative w-full h-full overflow-hidden rounded-tl-[110px] rounded-tr-2xl rounded-bl-2xl rounded-br-[48px] border border-white/15">
            <SafeImage
              src={property.mainImageUrl}
              alt={property.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              fallbackTitle={property.title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/82 via-transparent to-[#081C15]/35 pointer-events-none" />
            <div className="absolute top-5 left-6 pointer-events-none">
              <span className="inline-block bg-[#081C15]/90 border border-[#C89D46]/60 text-[#C89D46] px-3 py-1 rounded-md text-[10px] font-bold tracking-[0.14em] uppercase">
                DEMO PROPERTY — FICTIONAL SAMPLE
              </span>
            </div>
            <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white pointer-events-none">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C89D46]">
                  Demonstration Price ({displayCurrency}) · {property.neighborhood || 'Demo Location'}
                </p>
                <p className="font-mono-data text-2xl sm:text-3xl font-semibold mt-1">{formattedPrice}</p>
              </div>
              <span className="text-xs font-medium tracking-wider uppercase text-white/90">{statusTag}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className={`absolute top-8 right-8 w-10 h-10 rounded-full flex items-center justify-center bg-[#F8F5EE]/95 text-[#0D2B22] shadow-md transition-transform duration-200 hover:scale-105 cursor-pointer ${
              isFav ? 'text-[#B65B3A]' : ''
            }`}
          >
            <Heart className="w-4 h-4" fill={isFav ? '#B65B3A' : 'none'} />
          </button>
        </div>

        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between bg-white">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#646873] mb-3">
              <span className="font-semibold text-[#B65B3A] uppercase tracking-wider">
                DEMO PROPERTY — FICTIONAL SAMPLE
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0D2B22]">{property.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-data">{property.reference}</span>
            </div>

            <h3
              onClick={() => navigate({ type: 'property', propertyId: property.id })}
              className="font-display text-3xl sm:text-4xl font-semibold text-[#0D2B22] hover:text-[#B65B3A] transition-colors cursor-pointer leading-[1.12] mb-3"
            >
              {property.title}
            </h3>

            <p className="inline-flex items-center gap-1.5 text-sm text-[#646873] mb-4">
              <MapPin className="w-4 h-4 text-[#C89D46]" />
              <span>
                {property.neighborhood ? `${property.neighborhood} · ` : ''}
                {property.city} (Illustrative Demo)
              </span>
            </p>

            <p className="text-sm text-[#4A4F5A] leading-relaxed line-clamp-4 mb-6">{property.description}</p>

            {property.nearbyFacilities && property.nearbyFacilities.length > 0 && (
              <div className="bg-[#F8F5EE] border border-[#E7E0D3] rounded-2xl p-4 mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B65B3A] mb-1.5">
                  Illustrative Demo Features
                </p>
                <p className="text-xs text-[#1B1E1D]/85 leading-relaxed">
                  {property.nearbyFacilities.slice(0, 3).join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-[#E7E0D3] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs text-[#4A4F5A] tabular-nums">
              {property.bedrooms > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-[#C89D46]" />
                  {property.bedrooms} Beds
                </span>
              )}
              {property.bathrooms > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Bath className="w-4 h-4 text-[#C89D46]" />
                  {property.bathrooms} Baths
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 font-mono-data">
                <Maximize2 className="w-3.5 h-3.5 text-[#C89D46]" />
                {property.areaSqm} m²
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate({ type: 'property', propertyId: property.id })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0D2B22] text-white text-xs font-semibold hover:bg-[#164234] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Inspect Demo & 3D</span>
              <ArrowUpRight className="w-4 h-4 text-[#C89D46]" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'horizontal') {
    return (
      <article className="property-card-3d group w-[310px] sm:w-[340px] shrink-0 snap-start bg-white border border-[#DDD4C4] rounded-3xl overflow-hidden hover:shadow-xl flex flex-col">
        <div
          onClick={() => navigate({ type: 'property', propertyId: property.id })}
          className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-[#0D2B22] m-2.5 rounded-2xl"
        >
          <SafeImage
            src={property.mainImageUrl}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
            fallbackTitle={property.title}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/80 via-transparent to-[#081C15]/35 pointer-events-none" />
          <span className="absolute top-3 left-3 bg-[#081C15]/90 border border-[#C89D46]/50 text-[#C89D46] px-2.5 py-0.5 rounded text-[9px] font-bold tracking-[0.12em] uppercase pointer-events-none">
            DEMO SAMPLE
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-[#F8F5EE]/95 text-[#0D2B22] cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5" fill={isFav ? '#B65B3A' : 'none'} />
          </button>
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white pointer-events-none gap-2">
            <div>
              <p className="text-[9px] uppercase tracking-wider text-white/75">Demo Price</p>
              <span className="font-mono-data text-base font-semibold">{formattedPrice}</span>
            </div>
            <span className="text-[10px] uppercase tracking-wider text-[#C89D46]">{property.city}</span>
          </div>
        </div>

        <div className="px-5 pb-5 pt-2 flex flex-col flex-1 justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B65B3A] mb-1 truncate">
              DEMO PROPERTY — FICTIONAL SAMPLE
            </p>
            <h3
              onClick={() => navigate({ type: 'property', propertyId: property.id })}
              className="font-display text-xl font-semibold text-[#0D2B22] hover:text-[#B65B3A] cursor-pointer line-clamp-1"
            >
              {property.title}
            </h3>
            <p className="text-xs text-[#646873] mt-0.5 truncate">
              {property.neighborhood ? `${property.neighborhood} · ` : ''}
              {property.city}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E7E0D3] flex items-center justify-between text-xs text-[#4A4F5A]">
            <span className="font-mono-data">{property.areaSqm} m²</span>
            <button
              type="button"
              onClick={() => navigate({ type: 'property', propertyId: property.id })}
              className="inline-flex items-center gap-1 font-semibold text-[#0D2B22] hover:text-[#B65B3A] cursor-pointer whitespace-nowrap"
            >
              <span>Inspect</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  if (layout === 'list') {
    return (
      <article className="property-card-3d group bg-white border border-[#DDD4C4] rounded-2xl hover:shadow-lg flex flex-col sm:flex-row overflow-hidden">
        <div
          onClick={() => navigate({ type: 'property', propertyId: property.id })}
          className="relative sm:w-80 h-56 sm:h-auto shrink-0 overflow-hidden cursor-pointer bg-[#0D2B22]"
        >
          <SafeImage
            src={property.mainImageUrl}
            alt={property.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            fallbackTitle={property.title}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/25 pointer-events-none" />
          <span className="absolute top-3 left-3 bg-[#081C15]/90 border border-[#C89D46]/55 text-[#C89D46] px-2.5 py-0.5 rounded text-[9px] font-bold tracking-[0.12em] uppercase pointer-events-none">
            DEMO PROPERTY — FICTIONAL SAMPLE
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void toggleFavorite(property.id);
            }}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center bg-[#F8F5EE]/95 text-[#0D2B22] transition-transform duration-200 hover:scale-105 cursor-pointer ${
              isFav ? 'text-[#B65B3A]' : ''
            }`}
          >
            <Heart className="w-4 h-4" fill={isFav ? '#B65B3A' : 'none'} />
          </button>
        </div>

        <div className="p-6 flex flex-col justify-between flex-1 min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#646873] mb-2">
              <span className="font-bold text-[#B65B3A] uppercase tracking-wider">
                DEMO PROPERTY — FICTIONAL SAMPLE
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0D2B22]">{statusTag}</span>
              <span aria-hidden="true">·</span>
              <span>{property.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-data">{property.reference}</span>
            </div>

            <h3
              onClick={() => navigate({ type: 'property', propertyId: property.id })}
              className="font-display text-2xl font-semibold text-[#0D2B22] hover:text-[#B65B3A] transition-colors cursor-pointer mb-1 truncate"
            >
              {property.title}
            </h3>
            <p className="text-sm text-[#646873] mb-3">
              {property.neighborhood ? `${property.neighborhood} · ` : ''}
              {property.city} · {property.address || 'Demo Address — Not a Real Location'}
            </p>
            <p className="text-sm text-[#4A4F5A] line-clamp-2 mb-4">{property.description}</p>
          </div>

          <div className="pt-4 border-t border-[#E7E0D3] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5 text-xs text-[#4A4F5A] tabular-nums">
              {property.bedrooms > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-[#C89D46]" />
                  {property.bedrooms} Beds
                </span>
              )}
              {property.bathrooms > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Bath className="w-4 h-4 text-[#C89D46]" />
                  {property.bathrooms} Baths
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 font-mono-data">
                <Maximize2 className="w-3.5 h-3.5 text-[#C89D46]" />
                {property.areaSqm} m²
              </span>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-[#646873]">Demo Price</p>
                <span className="font-mono-data text-lg font-semibold text-[#0D2B22]">{formattedPrice}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate({ type: 'property', propertyId: property.id })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0D2B22] text-white text-xs font-semibold hover:bg-[#164234] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>View Demo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  const isArched = variant === 'arched';

  return (
    <article
      className={`property-card-3d group bg-white border border-[#DDD4C4] hover:shadow-xl flex flex-col overflow-hidden ${
        isArched ? 'rounded-t-[140px] rounded-b-3xl' : 'rounded-2xl'
      }`}
    >
      <div
        onClick={() => navigate({ type: 'property', propertyId: property.id })}
        className={`relative aspect-[4/3] w-full overflow-hidden cursor-pointer bg-[#0D2B22] ${
          isArched ? 'rounded-t-[136px] mx-0' : ''
        }`}
      >
        <SafeImage
          src={property.mainImageUrl}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          fallbackTitle={property.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/80 via-transparent to-[#081C15]/30 pointer-events-none" />

        <span
          className={`absolute ${
            isArched ? 'top-6 left-1/2 -translate-x-1/2' : 'top-3.5 left-3.5'
          } bg-[#081C15]/90 border border-[#C89D46]/55 text-[#C89D46] px-2.5 py-0.5 rounded text-[9px] font-bold tracking-[0.12em] uppercase whitespace-nowrap pointer-events-none`}
        >
          DEMO SAMPLE
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleFavorite(property.id);
          }}
          aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
          className={`absolute ${isArched ? 'top-6 right-6' : 'top-3.5 right-3.5'} w-9 h-9 rounded-full flex items-center justify-center bg-[#F8F5EE]/95 text-[#0D2B22] transition-transform duration-200 hover:scale-105 cursor-pointer shadow-sm ${
            isFav ? 'text-[#B65B3A]' : ''
          }`}
        >
          <Heart className="w-4 h-4" fill={isFav ? '#B65B3A' : 'none'} />
        </button>

        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white pointer-events-none gap-2">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/75">Demo Price</p>
            <span className="font-mono-data text-base sm:text-lg font-semibold tracking-tight truncate block">
              {formattedPrice}
            </span>
          </div>
          <span className="text-[10px] font-semibold tracking-wider uppercase text-[#C89D46] shrink-0">
            {statusTag}
          </span>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#B65B3A] mb-1 truncate">
            DEMO PROPERTY — FICTIONAL SAMPLE
          </p>
          <div className="flex items-center gap-2 text-xs text-[#646873] mb-1.5 truncate">
            <span className="truncate">{property.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate font-mono-data">{property.reference}</span>
          </div>

          <h3
            onClick={() => navigate({ type: 'property', propertyId: property.id })}
            className="font-display text-xl font-semibold text-[#0D2B22] hover:text-[#B65B3A] transition-colors cursor-pointer leading-snug mb-1 line-clamp-1"
          >
            {property.title}
          </h3>
          <p className="text-xs text-[#646873] mb-4 truncate">
            {property.neighborhood ? `${property.neighborhood} · ` : ''}
            {property.city} (Demo)
          </p>
        </div>

        <div className="pt-3.5 border-t border-[#E7E0D3] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3.5 text-xs text-[#4A4F5A] tabular-nums">
            {property.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1">
                <BedDouble className="w-3.5 h-3.5 text-[#C89D46]" />
                {property.bedrooms}
              </span>
            )}
            {property.bathrooms > 0 && (
              <span className="inline-flex items-center gap-1">
                <Bath className="w-3.5 h-3.5 text-[#C89D46]" />
                {property.bathrooms}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-mono-data">
              <Maximize2 className="w-3 h-3 text-[#C89D46]" />
              {property.areaSqm} m²
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate({ type: 'property', propertyId: property.id })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D2B22] hover:text-[#B65B3A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Inspect</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

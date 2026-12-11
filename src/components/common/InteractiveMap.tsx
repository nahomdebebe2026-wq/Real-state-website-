import { useMemo, useState } from 'react';
import { ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { CurrencyCode, Property } from '../../types';
import { ActiveExchangeRates, DEFAULT_FALLBACK_RATES } from '../../services/exchangeRateService';
import { formatCompactPrice, formatPrice } from '../../utils/formatters';
import { SafeImage } from './SafeImage';

interface InteractiveMapProps {
  properties: Property[];
  displayCurrency?: CurrencyCode;
  exchangeRates?: ActiveExchangeRates;
  onSelectProperty: (propertyId: string) => void;
  heightClass?: string;
}

type MapScope = 'ethiopia' | 'highland';

// Purely schematic illustrative canvas zones (no real GPS coordinates or street addresses)
const NATIONAL_SCHEMATIC_ZONES = [
  { name: 'Northern Lake Demo Zone', x: 28, y: 22 },
  { name: 'Central Highland Demo Zone', x: 52, y: 44 },
  { name: 'Eastern Ridge Demo Zone', x: 68, y: 48 },
  { name: 'Rift Trade Demo Zone', x: 64, y: 63 },
  { name: 'Southern Lakeside Demo Zone', x: 46, y: 76 },
];

const HIGHLAND_SCHEMATIC_ZONES = [
  { name: 'Demo Zone North', x: 34, y: 26 },
  { name: 'Demo Zone West', x: 22, y: 54 },
  { name: 'Demo Zone Central', x: 50, y: 46 },
  { name: 'Demo Zone East', x: 76, y: 38 },
  { name: 'Demo Zone South', x: 58, y: 70 },
];

function getSchematicPinPosition(prop: Property, index: number, scope: MapScope): { x: number; y: number } {
  const cityLower = (prop.city || '').toLowerCase();

  if (scope === 'ethiopia') {
    if (cityLower.includes('bahir')) return { x: 29, y: 26 };
    if (cityLower.includes('hawassa')) return { x: 47, y: 74 };
    if (cityLower.includes('bishoftu')) return { x: 59, y: 57 };
    if (cityLower.includes('adama')) return { x: 67, y: 61 };
  }

  // Spread schematic pins neatly around stylized zones without using real GPS coordinates
  const ringAngle = (index * 137.5 * Math.PI) / 180;
  const radiusX = scope === 'highland' ? 24 : 16;
  const radiusY = scope === 'highland' ? 20 : 14;
  const baseX = scope === 'highland' ? 50 : 51;
  const baseY = scope === 'highland' ? 46 : 43;

  const x = Math.min(86, Math.max(14, baseX + Math.cos(ringAngle) * radiusX * (0.55 + (index % 3) * 0.25)));
  const y = Math.min(78, Math.max(20, baseY + Math.sin(ringAngle) * radiusY * (0.55 + (index % 3) * 0.25)));
  return { x, y };
}

export function InteractiveMap({
  properties,
  displayCurrency = 'ETB',
  exchangeRates = DEFAULT_FALLBACK_RATES,
  onSelectProperty,
  heightClass = 'h-[520px]',
}: InteractiveMapProps) {
  const [activeId, setActiveId] = useState<string | null>(properties[0]?.id ?? null);

  const defaultScope: MapScope = useMemo(() => {
    if (properties.length > 0 && properties.every((p) => p.city.toLowerCase().includes('addis'))) {
      return 'highland';
    }
    return 'ethiopia';
  }, [properties]);

  const [scope, setScope] = useState<MapScope>(defaultScope);

  const activeProperty = properties.find((p) => p.id === activeId) || properties[0];

  const visibleProperties = useMemo(() => {
    if (scope === 'highland') {
      const inHighland = properties.filter((p) => p.city.toLowerCase().includes('addis'));
      return inHighland.length > 0 ? inHighland : properties;
    }
    return properties;
  }, [properties, scope]);

  const referenceLabels = scope === 'highland' ? HIGHLAND_SCHEMATIC_ZONES : NATIONAL_SCHEMATIC_ZONES;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-3xl bg-[#0D2B22] border border-[#DDD4C4] overflow-hidden shadow-md`}
    >
      <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="ethMapGrid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#C89D46" strokeWidth="0.45" />
          </pattern>
        </defs>
        <rect width="1000" height="600" fill="url(#ethMapGrid)" />
        <path
          d="M 140 80 Q 320 60 540 160 T 860 320 Q 740 480 480 540 Q 250 510 140 310 Z"
          fill="#164234"
          fillOpacity="0.45"
          stroke="#C89D46"
          strokeOpacity="0.4"
          strokeWidth="1.2"
        />
        <path
          d="M 420 40 C 480 180 590 310 470 570"
          fill="none"
          stroke="#C89D46"
          strokeWidth="1.1"
          strokeDasharray="5 6"
          strokeOpacity="0.55"
        />
        <path
          d="M 220 290 Q 490 250 820 340"
          fill="none"
          stroke="#E7E0D3"
          strokeWidth="0.7"
          strokeOpacity="0.35"
        />
      </svg>

      <div className="absolute inset-0 pointer-events-none">
        {referenceLabels.map((loc) => (
          <div
            key={loc.name}
            style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
            className="absolute -translate-x-1/2 translate-y-4 text-[10px] uppercase tracking-[0.14em] text-[#E7E0D3]/60 font-medium whitespace-nowrap"
          >
            {loc.name}
          </div>
        ))}
      </div>

      <div className="absolute inset-0">
        {visibleProperties.map((prop, idx) => {
          const { x, y } = getSchematicPinPosition(prop, idx, scope);
          const isSelected = activeProperty?.id === prop.id;
          return (
            <button
              key={prop.id}
              type="button"
              onClick={() => setActiveId(prop.id)}
              style={{ left: `${x}%`, top: `${y}%` }}
              title={`${prop.title} — ${prop.neighborhood || 'Demo Location'}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full text-xs font-mono-data transition-all cursor-pointer whitespace-nowrap shadow-lg border ${
                isSelected
                  ? 'bg-[#C89D46] text-[#081C15] border-white font-semibold scale-110 z-20'
                  : 'bg-[#F8F5EE] text-[#0D2B22] border-[#DDD4C4] hover:bg-white z-10'
              }`}
            >
              {formatCompactPrice(prop.price, prop.currency, displayCurrency, exchangeRates)}
            </button>
          );
        })}
      </div>

      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none z-20">
        <div className="pointer-events-auto rounded-full bg-[#081C15]/92 border border-white/15 px-4 py-2 text-xs text-[#F8F5EE] inline-flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-[#C89D46]" />
          <span>
            Stylized Demo Map ({visibleProperties.length} fictional {visibleProperties.length === 1 ? 'sample' : 'samples'} — no real coordinates)
          </span>
        </div>

        <div className="pointer-events-auto inline-flex rounded-full bg-[#081C15]/90 border border-white/15 p-1">
          <button
            type="button"
            onClick={() => setScope('ethiopia')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
              scope === 'ethiopia' ? 'bg-[#C89D46] text-[#081C15]' : 'text-[#F8F5EE]/80 hover:text-white'
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>National Schematic</span>
          </button>
          <button
            type="button"
            onClick={() => setScope('highland')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
              scope === 'highland' ? 'bg-[#C89D46] text-[#081C15]' : 'text-[#F8F5EE]/80 hover:text-white'
            }`}
          >
            Highland Zone View
          </button>
        </div>
      </div>

      {activeProperty && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[385px] rounded-2xl bg-white border border-[#DDD4C4] shadow-2xl flex overflow-hidden z-30">
          <div className="w-28 h-28 shrink-0 bg-[#0D2B22]">
            <SafeImage
              src={activeProperty.mainImageUrl}
              alt={activeProperty.title}
              className="w-full h-full object-cover"
              fallbackTitle={activeProperty.city}
            />
          </div>
          <div className="p-3.5 flex flex-col justify-between min-w-0 flex-1">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#B65B3A] truncate">
                DEMO PROPERTY — FICTIONAL SAMPLE
              </p>
              <p className="text-[11px] text-[#646873] font-medium truncate">
                {activeProperty.neighborhood ? `${activeProperty.neighborhood} · ` : ''}
                {activeProperty.city}
              </p>
              <h4 className="font-display text-base font-semibold text-[#0D2B22] truncate">
                {activeProperty.title}
              </h4>
              <p className="font-mono-data text-sm font-semibold text-[#0D2B22] mt-0.5">
                {formatPrice(
                  activeProperty.price,
                  activeProperty.currency,
                  displayCurrency,
                  activeProperty.listingType,
                  exchangeRates
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectProperty(activeProperty.id)}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0D2B22] hover:text-[#B65B3A] transition-colors cursor-pointer"
            >
              <span>Inspect Demo Property</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

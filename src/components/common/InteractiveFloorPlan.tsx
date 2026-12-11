import { useState } from 'react';
import { Layers, Maximize2, Ruler } from 'lucide-react';
import { ModelPreset } from '../../types';
import { sanitizeSafeUrl } from '../../utils/formatters';

interface RoomZone {
  id: string;
  label: string;
  areaSqm: number;
  x: number;
  y: number;
  w: number;
  h: number;
  level: 'ground' | 'upper';
  notes: string;
}

function getZonesForPreset(preset: ModelPreset, totalArea: number): RoomZone[] {
  const scale = Math.max(0.5, totalArea / 500);
  if (preset === 'commercial') {
    return [
      {
        id: 'atrium',
        label: 'Daylight Atrium & Reception',
        areaSqm: Math.round(180 * scale),
        x: 60,
        y: 60,
        w: 280,
        h: 170,
        level: 'ground',
        notes: 'Triple-height glazed reception hall clad in honed Ethiopian travertine stone',
      },
      {
        id: 'boardroom',
        label: 'Executive Boardroom Suite',
        areaSqm: Math.round(95 * scale),
        x: 350,
        y: 60,
        w: 190,
        h: 170,
        level: 'ground',
        notes: 'Acoustic bronze-framed conference wing with dedicated server & fiber room',
      },
      {
        id: 'gallery',
        label: 'Showroom / Diplomatic Wing',
        areaSqm: Math.round(140 * scale),
        x: 60,
        y: 240,
        w: 480,
        h: 110,
        level: 'ground',
        notes: 'Column-free span opening onto landscaped street frontage',
      },
      {
        id: 'skybridge',
        label: 'Upper Office Floorplate',
        areaSqm: Math.round(210 * scale),
        x: 80,
        y: 70,
        w: 440,
        h: 260,
        level: 'upper',
        notes: 'Modular open-plan workspace connected by brass-accented mezzanine stair',
      },
    ];
  }
  return [
    {
      id: 'living',
      label: 'Grand Living Salon',
      areaSqm: Math.round(118 * scale),
      x: 60,
      y: 60,
      w: 250,
      h: 150,
      level: 'ground',
      notes: 'Double-height reception space opening directly onto sheltered veranda',
    },
    {
      id: 'kitchen',
      label: 'Show & Culinary Kitchen',
      areaSqm: Math.round(54 * scale),
      x: 320,
      y: 60,
      w: 220,
      h: 150,
      level: 'ground',
      notes: 'Contemporary island paired with ventilated spice & preparation pantry',
    },
    {
      id: 'terrace',
      label: 'Courtyard & Garden Veranda',
      areaSqm: Math.round(110 * scale),
      x: 60,
      y: 220,
      w: 480,
      h: 120,
      level: 'ground',
      notes: 'Shaded outdoor dining terrace looking onto private compound greenery',
    },
    {
      id: 'primary',
      label: 'Primary Suite & Balcony',
      areaSqm: Math.round(82 * scale),
      x: 60,
      y: 65,
      w: 260,
      h: 185,
      level: 'upper',
      notes: 'Elevated sunrise loggia, walk-in walnut wardrobe, and stone bath',
    },
    {
      id: 'guest',
      label: 'Family Lounge & En-Suites',
      areaSqm: Math.round(96 * scale),
      x: 330,
      y: 65,
      w: 210,
      h: 185,
      level: 'upper',
      notes: 'En-suite bedrooms with acoustic timber shutters',
    },
  ];
}

export function InteractiveFloorPlan({
  preset,
  areaSqm,
  title,
  customFloorPlanUrl,
}: {
  preset: ModelPreset;
  areaSqm: number;
  title: string;
  customFloorPlanUrl?: string;
}) {
  const [level, setLevel] = useState<'ground' | 'upper'>('ground');
  const [showDimensions, setShowDimensions] = useState(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  const safeCustomPlanUrl =
    customFloorPlanUrl && customFloorPlanUrl !== 'interactive-blueprint'
      ? sanitizeSafeUrl(customFloorPlanUrl, { allowRelativeAsset: true })
      : '';

  if (safeCustomPlanUrl) {
    return (
      <div className="bg-white rounded-3xl border border-[#DDD4C4] p-4">
        <img
          src={safeCustomPlanUrl}
          alt={`${title} architectural floor plan`}
          referrerPolicy="no-referrer"
          decoding="async"
          className="w-full max-h-[480px] object-contain"
        />
      </div>
    );
  }

  const zones = getZonesForPreset(preset, areaSqm).filter((z) => z.level === level);
  const activeZone = zones.find((z) => z.id === selectedZoneId) || zones[0];

  return (
    <div className="bg-white rounded-3xl border border-[#DDD4C4] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#DDD4C4] bg-[#F8F5EE]">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#C89D46]" />
          <span className="text-sm font-semibold text-[#0D2B22]">Interactive Architectural Floor Plan</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setLevel('ground');
              setSelectedZoneId(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              level === 'ground' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#1B1E1D] border border-[#DDD4C4]'
            }`}
          >
            Ground Level
          </button>
          <button
            type="button"
            onClick={() => {
              setLevel('upper');
              setSelectedZoneId(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              level === 'upper' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#1B1E1D] border border-[#DDD4C4]'
            }`}
          >
            Upper Level
          </button>
          <button
            type="button"
            onClick={() => setShowDimensions((d) => !d)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showDimensions ? 'bg-[#C89D46]/20 text-[#0D2B22] border border-[#C89D46]' : 'bg-white text-[#1B1E1D] border border-[#DDD4C4]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            Dimensions
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 p-6 bg-[#FAF7F1] flex items-center justify-center">
          <svg
            viewBox="0 0 600 390"
            className="w-full max-w-[640px] h-auto select-none"
            role="img"
            aria-label={`Interactive blueprint for ${title}`}
          >
            <defs>
              <pattern id="bpGridEth" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E7E0D3" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect width="600" height="390" fill="url(#bpGridEth)" />
            <rect x="48" y="48" width="504" height="304" fill="none" stroke="#0D2B22" strokeWidth="2.5" />

            {zones.map((zone) => {
              const isSelected = activeZone?.id === zone.id;
              return (
                <g
                  key={zone.id}
                  onClick={() => setSelectedZoneId(zone.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.w}
                    height={zone.h}
                    fill={isSelected ? 'rgba(200, 157, 70, 0.22)' : '#FFFFFF'}
                    stroke={isSelected ? '#C89D46' : '#0D2B22'}
                    strokeWidth={isSelected ? '2' : '1.2'}
                  />
                  <text
                    x={zone.x + zone.w / 2}
                    y={zone.y + zone.h / 2 - 4}
                    textAnchor="middle"
                    className="fill-[#0D2B22] text-[12px] font-semibold"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {zone.label}
                  </text>
                  {showDimensions && (
                    <text
                      x={zone.x + zone.w / 2}
                      y={zone.y + zone.h / 2 + 16}
                      textAnchor="middle"
                      className="fill-[#646873] text-[11px]"
                      style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                    >
                      {zone.areaSqm} m²
                    </text>
                  )}
                </g>
              );
            })}

            <g transform="translate(568, 34)">
              <circle cx="0" cy="0" r="14" fill="#FFFFFF" stroke="#0D2B22" strokeWidth="1" />
              <path d="M 0 -9 L 4 5 L 0 2 L -4 5 Z" fill="#C89D46" />
              <text x="0" y="24" textAnchor="middle" className="fill-[#0D2B22] text-[9px] font-semibold">
                N
              </text>
            </g>
          </svg>
        </div>

        <div className="p-6 border-t lg:border-t-0 lg:border-l border-[#DDD4C4] flex flex-col justify-between bg-white">
          <div>
            <p className="text-xs tracking-wider uppercase text-[#B65B3A] font-medium mb-1">
              Selected Space · {level === 'ground' ? 'Ground Level' : 'Upper Level'}
            </p>
            <h4 className="font-display text-2xl font-semibold text-[#0D2B22] mb-2">
              {activeZone?.label}
            </h4>
            <p className="font-mono-data text-lg text-[#1B1E1D] mb-3">{activeZone?.areaSqm} m²</p>
            <p className="text-sm text-[#4A4F5A] leading-relaxed mb-6">{activeZone?.notes}</p>
          </div>

          <div className="pt-4 border-t border-[#E7E0D3] space-y-2">
            <div className="flex items-center justify-between text-xs text-[#646873]">
              <span>Total Net Internal Area</span>
              <span className="font-mono-data font-medium text-[#0D2B22]">{areaSqm} m²</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#646873]">
              <Maximize2 className="w-3.5 h-3.5 text-[#C89D46]" />
              <span>Click any blueprint room above to inspect dimensions</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

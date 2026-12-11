import React, { lazy, Suspense, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { PropertyCard } from '../properties/PropertyCard';
import { SafeImage } from '../common/SafeImage';
import { HomepageSection, ListingType } from '../../types';

const HeroArchitectureScene = lazy(() =>
  import('../three/HeroArchitectureScene').then((m) => ({ default: m.HeroArchitectureScene }))
);

const TONE_CLASSES: Record<HomepageSection['backgroundTone'], string> = {
  ivory: 'bg-[#F8F5EE] text-[#1B1E1D]',
  white: 'bg-white text-[#1B1E1D]',
  navy: 'bg-[#0D2B22] text-[#F8F5EE] lalibela-lattice-dark',
  charcoal: 'bg-[#1B1E1D] text-[#F8F5EE]',
};

const ETHIOPIAN_SUGGESTED_LOCATIONS = [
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

export function HomePage() {
  const {
    effectiveSettings,
    effectiveSections,
    properties,
    categories,
    locations,
    agents,
    testimonials,
    displayCurrency,
    navigate,
    showToast,
  } = usePlatform();

  const [searchTab, setSearchTab] = useState<ListingType>('buy');
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  const carouselRef = useRef<HTMLDivElement | null>(null);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      type: 'explore',
      initialFilters: {
        listingType: searchTab,
        query: locationQuery,
        category: selectedCategory,
        minPrice,
        maxPrice,
      },
    });
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setNewsletterDone(true);
    setNewsletterEmail('');
    showToast('Subscribed to ESTATELY Ethiopia market dispatches.', 'success');
  };

  const scrollCarousel = (dir: 'prev' | 'next') => {
    if (!carouselRef.current) return;
    const offset = dir === 'next' ? 380 : -380;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const featuredProperties = properties.filter((p) => p.featured);
  const displayFeatured = featuredProperties.length > 0 ? featuredProperties : properties;

  const renderSection = (section: HomepageSection) => {
    const isDark = section.backgroundTone === 'navy' || section.backgroundTone === 'charcoal';
    const sectionClass = TONE_CLASSES[section.backgroundTone] || TONE_CLASSES.ivory;
    const subTextClass = isDark ? 'text-[#F8F5EE]/75' : 'text-[#4A4F5A]';
    const headingClass = isDark ? 'text-white' : 'text-[#0D2B22]';

    if (section.type === 'propertyGrid') {
      const items = displayFeatured.slice(0, section.maxItems || 4);
      const leadProperty = items[0];
      const secondaryProperties = items.slice(1, 4);

      return (
        <section key={section.id} className={`py-20 sm:py-24 ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                {section.eyebrow && (
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className={`font-display text-3xl sm:text-5xl font-semibold text-balance leading-[1.08] ${headingClass}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className={`mt-3 text-base leading-relaxed ${subTextClass}`}>{section.subtitle}</p>
                )}
              </div>
              {section.ctaLabel && (
                <button
                  type="button"
                  onClick={() => navigate({ type: 'explore' })}
                  className={`inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 border-b pb-1.5 transition-colors cursor-pointer ${
                    isDark
                      ? 'text-white border-[#C89D46] hover:text-[#C89D46]'
                      : 'text-[#0D2B22] border-[#0D2B22] hover:text-[#B65B3A] hover:border-[#B65B3A]'
                  }`}
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {leadProperty && (
              <div className="mb-10">
                <PropertyCard property={leadProperty} variant="featured-spotlight" />
              </div>
            )}

            {secondaryProperties.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
                {secondaryProperties.map((prop, idx) => (
                  <div key={prop.id} className={idx === 1 ? 'lg:mt-8' : ''}>
                    <PropertyCard property={prop} variant="arched" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.type === 'propertyCarousel') {
      const items = properties.slice(0, section.maxItems || 8);
      return (
        <section key={section.id} className={`py-20 sm:py-24 overflow-hidden ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                {section.eyebrow && (
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C89D46] mb-2">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance ${headingClass}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className={`mt-2.5 text-base leading-relaxed ${subTextClass}`}>{section.subtitle}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollCarousel('prev')}
                  aria-label="Scroll listings left"
                  className="w-10 h-10 rounded-full border border-[#DDD4C4] bg-white text-[#0D2B22] flex items-center justify-center hover:border-[#C89D46] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('next')}
                  aria-label="Scroll listings right"
                  className="w-10 h-10 rounded-full border border-[#DDD4C4] bg-white text-[#0D2B22] flex items-center justify-center hover:border-[#C89D46] cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={carouselRef}
              className="flex gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-4"
            >
              {items.map((prop) => (
                <PropertyCard key={prop.id} property={prop} variant="horizontal" />
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (section.type === 'customContent' && section.id === 'sec_categories') {
      const visibleCats = categories.filter((c) => c.visible).slice(0, section.maxItems || 10);
      const spotlightCats = visibleCats.slice(0, 2);
      const compactCats = visibleCats.slice(2);

      const mapCategoryFilter = (name: string) => ({
        category: name,
        listingType:
          name.includes('Commercial') ||
          name.includes('Office') ||
          name.includes('Land') ||
          name.includes('Investment')
            ? ('commercial' as const)
            : name.includes('Rental') || name.includes('Furnished')
            ? ('rent' as const)
            : ('all' as const),
      });

      return (
        <section key={section.id} className={`py-20 sm:py-24 border-y border-[#E7E0D3] lalibela-lattice ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="max-w-2xl mb-12">
              {section.eyebrow && (
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
                  {section.eyebrow}
                </p>
              )}
              <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance ${headingClass}`}>
                {section.title}
              </h2>
              {section.subtitle && (
                <p className={`mt-3 text-base leading-relaxed ${subTextClass}`}>{section.subtitle}</p>
              )}
            </div>

            {spotlightCats.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {spotlightCats.map((cat, idx) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate({ type: 'explore', initialFilters: mapCategoryFilter(cat.name) })}
                    className={`group relative h-72 overflow-hidden bg-[#0D2B22] text-left cursor-pointer border border-[#DDD4C4] ${
                      idx === 0 ? 'rounded-tl-[96px] rounded-br-3xl rounded-tr-2xl rounded-bl-2xl' : 'rounded-tr-[96px] rounded-bl-3xl rounded-tl-2xl rounded-br-2xl'
                    }`}
                  >
                    <SafeImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.05] opacity-85"
                      fallbackTitle={cat.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/92 via-[#081C15]/35 to-transparent" />
                    <div className="absolute bottom-6 left-7 right-7 text-white">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#C89D46] mb-1">Featured Discipline</p>
                      <h3 className="font-display text-3xl font-semibold mb-1">{cat.name}</h3>
                      <p className="text-xs text-white/80 line-clamp-2 max-w-md">{cat.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {compactCats.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {compactCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigate({ type: 'explore', initialFilters: mapCategoryFilter(cat.name) })}
                    className="group bg-[#F8F5EE] hover:bg-[#0D2B22] text-left p-5 rounded-2xl border border-[#DDD4C4] hover:border-[#0D2B22] transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="font-display text-2xl font-semibold text-[#0D2B22] group-hover:text-white transition-colors">
                          {cat.name}
                        </h3>
                        <ArrowRight className="w-4 h-4 text-[#C89D46] shrink-0 transition-transform group-hover:translate-x-1" />
                      </div>
                      <p className="text-xs text-[#4A4F5A] group-hover:text-[#F8F5EE]/80 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (section.type === 'locationGrid') {
      const locs = locations.filter((l) => l.featured).slice(0, section.maxItems || 6);
      return (
        <section key={section.id} className={`relative py-20 sm:py-24 ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                {section.eyebrow && (
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C89D46] mb-2">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance ${headingClass}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className={`mt-3 text-base leading-relaxed ${subTextClass}`}>{section.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate({ type: 'explore' })}
                className="inline-flex items-center gap-2 text-sm font-semibold text-white border-b border-[#C89D46] pb-1 hover:text-[#C89D46] cursor-pointer whitespace-nowrap"
              >
                <span>{section.ctaLabel || 'Explore Ethiopia Map'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {locs.map((loc, idx) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() =>
                    navigate({
                      type: 'explore',
                      initialFilters: {
                        city: loc.city === 'Addis Ababa' ? '' : loc.city,
                        query: loc.city === 'Addis Ababa' && loc.neighborhood ? loc.neighborhood.split('&')[0].trim() : '',
                      },
                    })
                  }
                  className={`group relative h-80 overflow-hidden bg-[#081C15] text-left cursor-pointer border border-white/15 ${
                    idx % 2 === 0 ? 'rounded-t-[110px] rounded-b-3xl' : 'rounded-3xl'
                  }`}
                >
                  <SafeImage
                    src={loc.imageUrl}
                    alt={`${loc.neighborhood || loc.city}, Ethiopia`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                    fallbackTitle={loc.neighborhood || loc.city}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081C15]/95 via-[#081C15]/40 to-transparent" />
                  <div className="absolute bottom-5 left-6 right-6 text-white">
                    <p className="text-[11px] uppercase tracking-wider text-[#C89D46] mb-1 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>{loc.city} · Ethiopia</span>
                    </p>
                    <h3 className="font-display text-2xl font-semibold">
                      {loc.neighborhood || loc.city}
                    </h3>
                    <p className="text-xs text-white/75 mt-2 line-clamp-2 leading-relaxed">{loc.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (section.type === 'statistics' || section.type === 'imageAndText') {
      return (
        <section key={section.id} className={`py-20 sm:py-24 border-y border-[#E7E0D3] ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 flex flex-col justify-between">
                <div>
                  {section.eyebrow && (
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
                      {section.eyebrow}
                    </p>
                  )}
                  <h2 className={`font-display text-3xl sm:text-5xl font-semibold text-balance mb-4 leading-[1.08] ${headingClass}`}>
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className={`text-base leading-relaxed mb-4 ${subTextClass}`}>{section.subtitle}</p>
                  )}
                  {section.body && (
                    <p className={`text-sm leading-relaxed mb-8 ${subTextClass}`}>{section.body}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#E7E0D3]">
                  <div>
                    <Compass className="w-5 h-5 text-[#C89D46] mb-2.5" />
                    <h3 className="text-sm font-semibold text-[#0D2B22] mb-1">01. Schematic Demo Map</h3>
                    <p className="text-xs text-[#4A4F5A] leading-relaxed">
                      Filter Demo Locations 01–14 across broad illustrative regions with synthetic schematic positioning.
                    </p>
                  </div>
                  <div>
                    <Layers className="w-5 h-5 text-[#C89D46] mb-2.5" />
                    <h3 className="text-sm font-semibold text-[#0D2B22] mb-1">02. Spatial & Demo Currency</h3>
                    <p className="text-xs text-[#4A4F5A] leading-relaxed">
                      Inspect 3D architectural massing, blueprints, and illustrative ETB / USD / EUR demo estimates.
                    </p>
                  </div>
                  <div>
                    <ShieldCheck className="w-5 h-5 text-[#C89D46] mb-2.5" />
                    <h3 className="text-sm font-semibold text-[#0D2B22] mb-1">03. Unified CMS</h3>
                    <p className="text-xs text-[#4A4F5A] leading-relaxed">
                      Manage fictional sample blocks, demo listings, and currency settings directly via Firestore CMS.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 relative pb-8 pr-4 sm:pr-8">
                <div className="overflow-hidden rounded-tl-[130px] rounded-br-[60px] rounded-tr-3xl rounded-bl-3xl border border-[#DDD4C4] h-[420px] shadow-md">
                  <SafeImage
                    src={section.imageUrl || effectiveSettings.heroImageUrl}
                    alt={section.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={section.title}
                  />
                </div>
                <div className="hidden sm:block absolute bottom-0 right-0 w-64 rounded-2xl bg-[#0D2B22] text-[#F8F5EE] p-5 border border-[#C89D46]/40 shadow-xl">
                  <p className="text-[11px] uppercase tracking-wider text-[#C89D46] mb-1">
                    Ethiopian Birr Demo Base
                  </p>
                  <p className="font-display text-xl leading-snug">
                    Illustrative ETB, USD &amp; EUR Demonstration Pricing
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (section.type === 'agentProfiles') {
      const visibleAgents = agents.filter((a) => a.active).slice(0, section.maxItems || 3);
      return (
        <section key={section.id} className={`py-20 sm:py-24 ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                {section.eyebrow && (
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance ${headingClass}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className={`mt-3 text-base leading-relaxed ${subTextClass}`}>{section.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate({ type: 'agents' })}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D2B22] border-b border-[#0D2B22] pb-1 hover:text-[#B65B3A] hover:border-[#B65B3A] cursor-pointer whitespace-nowrap"
              >
                <span>All Sample Advisors</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {visibleAgents.map((agent) => (
                <div
                  key={agent.id}
                  className="bg-white border border-[#DDD4C4] rounded-3xl p-6 flex flex-col justify-between hover:shadow-lg transition-shadow"
                >
                  <div>
                    <div className="flex items-center gap-4 mb-5">
                      <div className="w-20 h-24 rounded-t-full rounded-b-xl overflow-hidden shrink-0 border border-[#DDD4C4]">
                        <SafeImage
                          src={agent.photoUrl}
                          alt={agent.name}
                          className="w-full h-full object-cover"
                          fallbackTitle={agent.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-2xl font-semibold text-[#0D2B22] truncate">
                          {agent.name}
                        </h3>
                        <p className="text-xs text-[#646873] line-clamp-2">{agent.title}</p>
                        <p className="text-xs font-medium text-[#B65B3A] mt-1">{agent.city}</p>
                      </div>
                    </div>
                    <p className="text-sm text-[#4A4F5A] leading-relaxed mb-4">{agent.bio}</p>
                  </div>
                  <div className="pt-4 border-t border-[#E7E0D3] text-xs text-[#646873] flex items-center justify-between gap-2">
                    <span className="truncate">{agent.specialties.join(' · ')}</span>
                    <button
                      type="button"
                      onClick={() => navigate({ type: 'agents' })}
                      className="text-[#0D2B22] font-semibold hover:text-[#B65B3A] shrink-0 cursor-pointer"
                    >
                      Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (section.type === 'testimonials') {
      return (
        <section key={section.id} className={`py-20 sm:py-24 border-t border-[#E7E0D3] ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="max-w-2xl mb-12">
              {section.eyebrow && (
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
                  {section.eyebrow}
                </p>
              )}
              <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance ${headingClass}`}>
                {section.title}
              </h2>
              {section.subtitle && <p className={`mt-2 text-sm ${subTextClass}`}>{section.subtitle}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {testimonials.slice(0, section.maxItems || 3).map((t, idx) => (
                <blockquote
                  key={t.id}
                  className={`bg-[#F8F5EE] border border-[#DDD4C4] rounded-3xl p-7 flex flex-col justify-between ${
                    idx === 1 ? 'md:translate-y-4' : ''
                  }`}
                >
                  <p className="font-display text-2xl italic text-[#0D2B22] leading-relaxed mb-6">
                    “{t.quote}”
                  </p>
                  <footer className="text-xs text-[#646873] pt-4 border-t border-[#E7E0D3]">
                    <span className="font-semibold text-[#0D2B22] block">{t.authorName}</span>
                    <span className="block mt-0.5">
                      {t.authorRole}
                      {t.location ? ` · ${t.location}` : ''}
                    </span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (section.type === 'newsletter' || section.type === 'callToAction') {
      return (
        <section key={section.id} className={`py-20 ${sectionClass}`}>
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                {section.eyebrow && (
                  <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C89D46] mb-2">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className={`font-display text-3xl sm:text-4xl font-semibold text-balance mb-3 ${headingClass}`}>
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className={`text-base leading-relaxed max-w-2xl mb-6 ${subTextClass}`}>{section.subtitle}</p>
                )}
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: 'contact' })}
                    className="px-6 py-3 rounded-full bg-[#C89D46] text-[#081C15] text-sm font-semibold hover:bg-[#d6ac58] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {section.ctaLabel || 'Contact Advisory Desk'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'explore' })}
                    className={`px-6 py-3 rounded-full text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isDark
                        ? 'border-white/25 text-white hover:bg-white/10'
                        : 'border-[#0D2B22] text-[#0D2B22] hover:bg-[#0D2B22] hover:text-white'
                    }`}
                  >
                    Browse All Properties
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-3xl bg-white/8 backdrop-blur-md border border-white/15 p-7">
                <h3 className="font-display text-2xl font-semibold text-white mb-2">
                  Ethiopian Portfolio Dispatches
                </h3>
                <p className="text-xs text-[#F8F5EE]/75 mb-4">
                  Receive curated demonstration updates across Addis Ababa and Ethiopian growth cities.
                </p>
                {newsletterDone ? (
                  <div className="flex items-center gap-2 text-sm text-[#C89D46] py-3">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>You are subscribed to ESTATELY dispatches.</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="nahomdebebe2026@gmail.com"
                      className="flex-1 rounded-full bg-white text-[#0D2B22] px-4 py-3 text-sm outline-none"
                    />
                    <button
                      type="submit"
                      className="px-5 py-3 rounded-full bg-[#C89D46] text-[#081C15] text-sm font-semibold hover:bg-[#d6ac58] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Subscribe
                    </button>
                  </form>
                )}
                <p className="text-[11px] text-[#F8F5EE]/65 mt-2.5">
                  Demo UI only — fictional portfolio dispatches; no external emails are transmitted.
                </p>
              </div>
            </div>
          </div>
        </section>
      );
    }

    return (
      <section key={section.id} className={`py-16 ${sectionClass}`}>
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
          {section.eyebrow && (
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C89D46] mb-2">
              {section.eyebrow}
            </p>
          )}
          <h2 className={`font-display text-3xl font-semibold mb-3 ${headingClass}`}>{section.title}</h2>
          {section.subtitle && <p className={`text-base mb-4 max-w-3xl ${subTextClass}`}>{section.subtitle}</p>}
          {section.body && <p className={`text-sm leading-relaxed max-w-3xl ${subTextClass}`}>{section.body}</p>}
        </div>
      </section>
    );
  };

  const searchTabLabels: { id: ListingType; label: string }[] = [
    { id: 'buy', label: 'Buy Property' },
    { id: 'rent', label: 'Rent Property' },
    { id: 'commercial', label: 'Explore Investment' },
  ];

  return (
    <div>
      <section className="relative min-h-[90vh] flex items-end pb-20 pt-28 overflow-hidden bg-[#081C15]">
        <Suspense
          fallback={
            <div className="absolute inset-0 overflow-hidden bg-[#081C15]">
              <SafeImage
                src={effectiveSettings.heroImageUrl}
                alt="Modern Ethiopian architectural residence"
                eager
                className="w-full h-full object-cover opacity-80"
                fallbackTitle="ESTATELY Ethiopia"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081C15] via-[#081C15]/50 to-[#081C15]/35" />
            </div>
          }
        >
          <HeroArchitectureScene
            enabled={effectiveSettings.hero3DEnabled}
            fallbackImageUrl={effectiveSettings.heroImageUrl}
          />
        </Suspense>

        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl mb-10"
          >
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#C89D46] mb-3">
              {effectiveSettings.tagline} · Sample Showcase
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-semibold text-white leading-[1.03] text-balance mb-4">
              {effectiveSettings.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-[#F8F5EE]/90 leading-relaxed max-w-2xl">
              {effectiveSettings.heroSubtitle}
            </p>
          </motion.div>

          {effectiveSettings.showHeroSearch && (
            <motion.form
              onSubmit={handleHeroSearch}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="glass-ethiopia rounded-3xl border border-white/60 shadow-2xl max-w-6xl overflow-hidden"
            >
              <div className="flex flex-wrap items-center border-b border-[#DDD4C4] bg-[#F8F5EE]/80 px-2 pt-2 gap-1">
                {searchTabLabels.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchTab(tab.id)}
                    className={`px-5 py-2.5 rounded-t-xl text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap ${
                      searchTab === tab.id
                        ? 'bg-white text-[#0D2B22] border-t-2 border-t-[#C89D46]'
                        : 'text-[#646873] hover:text-[#0D2B22]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-4 sm:p-5 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                    Demo Location / Region
                  </label>
                  <input
                    type="text"
                    list="ethiopia-locations-list"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Demo Location 01, Hawassa..."
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm text-[#0D2B22] outline-none focus:border-[#C89D46]"
                  />
                  <datalist id="ethiopia-locations-list">
                    {ETHIOPIAN_SUGGESTED_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                    Property Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm text-[#0D2B22] outline-none focus:border-[#C89D46]"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                    Min ({displayCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder={displayCurrency === 'ETB' ? 'e.g. 20000000' : 'e.g. 150000'}
                    className="w-full rounded-xl px-3 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm font-mono-data text-[#0D2B22] outline-none focus:border-[#C89D46]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                    Max ({displayCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder={displayCurrency === 'ETB' ? 'e.g. 150000000' : 'e.g. 1200000'}
                    className="w-full rounded-xl px-3 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm font-mono-data text-[#0D2B22] outline-none focus:border-[#C89D46]"
                  />
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    className="w-full rounded-xl py-2.5 px-4 bg-[#0D2B22] text-white text-sm font-semibold hover:bg-[#164234] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 text-[#C89D46]" />
                    <span>Search</span>
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 leading-none pointer-events-none z-10" aria-hidden="true">
          <svg viewBox="0 0 1440 48" className="w-full h-8 sm:h-11 fill-[#F8F5EE]" preserveAspectRatio="none">
            <path d="M0,12 C420,52 1020,0 1440,34 L1440,48 L0,48 Z" />
          </svg>
        </div>
      </section>

      <div className="bg-[#E7E0D3]/80 border-b border-[#DDD4C4] px-6 py-3 text-center text-xs text-[#1B1E1D]">
        <span className="inline-flex flex-wrap items-center justify-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-[#B65B3A] shrink-0" />
          <span>
            <strong className="uppercase tracking-wider text-[#B65B3A]">Demonstration Notice:</strong> All property listings, prices, locations, addresses, and contact details on this site are strictly fictional and presented for showcase purposes only.
          </span>
        </span>
      </div>

      {effectiveSections.map((section) => renderSection(section))}
    </div>
  );
}

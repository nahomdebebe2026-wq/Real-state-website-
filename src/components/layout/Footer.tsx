import { Mail, MapPin, Phone } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { CurrencyCode } from '../../types';
import { CURRENCY_LABELS } from '../../utils/formatters';

export function Footer({ onOpenDeveloper }: { onOpenDeveloper: () => void }) {
  const { effectiveSettings, navItems, navigate, displayCurrency, setDisplayCurrency, exchangeRates } = usePlatform();

  const footerLinks = navItems
    .filter((i) => i.location === 'footer' && i.visible)
    .sort((a, b) => a.order - b.order);

  const contactEmail = effectiveSettings.contactEmail || 'nahomdebebe2026@gmail.com';
  const contactPhone = effectiveSettings.contactPhone || '0000000000';
  const officeAddress = effectiveSettings.officeAddress || 'Demo Address — Not a Real Location';

  return (
    <footer className="relative bg-[#0D2B22] text-[#F8F5EE] overflow-hidden">
      <div className="w-full overflow-hidden leading-none bg-[#F8F5EE]" aria-hidden="true">
        <svg viewBox="0 0 1440 54" className="w-full h-9 sm:h-12 fill-[#0D2B22]" preserveAspectRatio="none">
          <path d="M0,48 C340,6 760,0 1440,42 L1440,54 L0,54 Z" />
        </svg>
      </div>

      <div className="lalibela-lattice-dark">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 pt-14 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/12">
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2.5 mb-2">
                <span
                  className="w-7 h-7 rounded-t-full border border-[#C89D46] text-[#C89D46] flex items-center justify-center text-xs font-display font-bold"
                  aria-hidden="true"
                >
                  E
                </span>
                <h2 className="font-display text-3xl tracking-[0.14em] uppercase font-semibold text-white">
                  {effectiveSettings.brandName}
                </h2>
              </div>
              <p className="text-xs tracking-wider uppercase text-[#C89D46] mb-4">
                {effectiveSettings.tagline}
              </p>
              <p className="text-sm text-[#F8F5EE]/75 leading-relaxed">
                {effectiveSettings.footerDescription}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[#C89D46] mb-4">
                Demo Portfolio Showcase
              </h3>
              <ul className="space-y-2.5 text-sm text-[#F8F5EE]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'explore', initialFilters: { listingType: 'buy' } })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Sample Houses & Villas
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'explore', initialFilters: { listingType: 'rent' } })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Sample Rental Apartments
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'explore', initialFilters: { listingType: 'commercial' } })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Sample Commercial, Offices & Land
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: 'new-developments' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Sample Developments
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'agents' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Sample Property Advisors
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[#C89D46] mb-4">
                Disclosures & Pages
              </h3>
              <ul className="space-y-2.5 text-sm text-[#F8F5EE]/80">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: 'about' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About ESTATELY Demo
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: 'contact' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Demo Contact Desk
                  </button>
                </li>
                {footerLinks.map((link) => (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() =>
                        link.href.startsWith('/page/')
                          ? navigate({ type: 'page', slug: link.href.replace('/page/', '') })
                          : navigate({ type: 'explore' })
                      }
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={onOpenDeveloper}
                    className="text-[#C89D46] hover:text-white font-semibold transition-colors cursor-pointer"
                  >
                    Developer Profile
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[#C89D46] mb-4">
                Demonstration Contact Info
              </h3>
              <div className="space-y-3 text-sm text-[#F8F5EE]/80 mb-6">
                <p className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />
                  <span className="break-all">{contactEmail}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />
                  <span className="tabular-nums">{contactPhone}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />
                  <span>{officeAddress}</span>
                </p>
              </div>

              <div className="bg-white/6 border border-white/12 rounded-xl p-3.5">
                <label className="block text-[11px] uppercase tracking-wider text-[#C89D46] mb-1.5">
                  Display Currency (ETB Demo Base)
                </label>
                <select
                  value={displayCurrency}
                  onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
                  className="bg-[#081C15] border border-white/20 rounded-lg text-white text-xs px-3 py-2 w-full cursor-pointer"
                >
                  {(['ETB', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {code} — {CURRENCY_LABELS[code].name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#F8F5EE]/65 mt-2 leading-relaxed">
                  Illustrative Demo Rate (Not Live or Verified FX): 1 USD ≈ ETB {exchangeRates.etbPerUsd.toFixed(2)} · 1 EUR ≈ ETB {exchangeRates.etbPerEur.toFixed(2)}.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#F8F5EE]/75">
            <p className="text-center md:text-left">
              Demonstration Website Only — All listings, prices, addresses, and contacts are fictional sample data.
            </p>
            <button
              type="button"
              onClick={onOpenDeveloper}
              className="font-medium text-[#C89D46] hover:text-white transition-colors cursor-pointer text-center md:text-right"
            >
              Designed &amp; Developed by Nahom Debebe | Ramoda Technologies
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

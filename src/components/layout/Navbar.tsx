import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Code2, Eye, Globe, LayoutDashboard, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { CurrencyCode, NavigationMenuItem } from '../../types';
import { CURRENCY_LABELS, sanitizeSafeUrl } from '../../utils/formatters';

const CURRENCY_OPTIONS: CurrencyCode[] = ['ETB', 'USD', 'EUR'];

export function Navbar({ onOpenDeveloper }: { onOpenDeveloper: () => void }) {
  const { firebaseUser, userProfile, isAdmin, isAgent, setAuthModalOpen, signOutUser } = useAuth();
  const {
    view,
    navigate,
    navItems,
    effectiveSettings,
    previewMode,
    setPreviewMode,
    displayCurrency,
    setDisplayCurrency,
  } = usePlatform();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const currencyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isHeroTop = view.type === 'home' && !scrolled;

  const headerLinks = navItems
    .filter((item) => item.location === 'header' && item.visible)
    .sort((a, b) => a.order - b.order);

  const handleNavClick = (item: NavigationMenuItem) => {
    setMobileOpen(false);
    const href = item.href.trim();
    if (href === '#home' || href === '/') {
      navigate({ type: 'home' });
    } else if (href === '#buy') {
      navigate({ type: 'explore', initialFilters: { listingType: 'buy' } });
    } else if (href === '#rent') {
      navigate({ type: 'explore', initialFilters: { listingType: 'rent' } });
    } else if (href === '#commercial') {
      navigate({ type: 'explore', initialFilters: { listingType: 'commercial' } });
    } else if (href === '#explore') {
      navigate({ type: 'explore' });
    } else if (href === '#agents') {
      navigate({ type: 'agents' });
    } else if (href.startsWith('/page/')) {
      navigate({ type: 'page', slug: href.replace('/page/', '') });
    } else {
      navigate({ type: 'explore' });
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-40">
      {previewMode && (
        <div className="bg-[#C89D46] text-[#081C15] px-4 py-1.5 text-xs font-medium flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Eye className="w-3.5 h-3.5" />
            <span>CMS Preview Mode Active — Viewing unpublished draft changes</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate({ type: 'admin', tab: 'homepage' })}
              className="underline font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Return to Editor
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="px-2.5 py-0.5 rounded bg-[#081C15] text-white text-[11px] cursor-pointer whitespace-nowrap shrink-0"
            >
              Exit Preview
            </button>
          </div>
        </div>
      )}

      {!previewMode && effectiveSettings.promoBannerVisible && effectiveSettings.promoBannerText && (
        <div className="bg-[#0D2B22] text-[#F8F5EE] px-4 py-1.5 text-center text-xs tracking-wide border-b border-white/10 truncate">
          {effectiveSettings.promoBannerText}
        </div>
      )}

      <header
        className={`transition-all duration-300 ${
          isHeroTop
            ? 'bg-[#081C15]/55 backdrop-blur-md text-white border-b border-white/15'
            : 'bg-[#F8F5EE]/95 backdrop-blur-md text-[#0D2B22] border-b border-[#DDD4C4] shadow-sm'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate({ type: 'home' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            {(() => {
              const safeLogoUrl = sanitizeSafeUrl(effectiveSettings.logoUrl, { allowRelativeAsset: true });
              return safeLogoUrl ? (
                <img
                  src={safeLogoUrl}
                  alt={effectiveSettings.brandName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-auto object-contain"
                />
              ) : (
              <span
                className={`w-7 h-7 rounded-t-full border flex items-center justify-center text-[11px] font-display font-bold ${
                  isHeroTop ? 'border-[#C89D46] text-[#C89D46]' : 'border-[#0D2B22] text-[#0D2B22]'
                }`}
                aria-hidden="true"
              >
                E
              </span>
              );
            })()}
            <span className="font-display text-2xl font-semibold tracking-[0.14em] uppercase whitespace-nowrap shrink-0">
              {effectiveSettings.brandName || 'ESTATELY'}
            </span>
          </button>

          <nav className="hidden xl:flex items-center gap-4" aria-label="Primary navigation">
            {headerLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`text-[13px] font-medium whitespace-nowrap shrink-0 pb-0.5 border-b border-transparent transition-colors cursor-pointer ${
                  isHeroTop
                    ? 'text-white/90 hover:text-white hover:border-[#C89D46]'
                    : 'text-[#1B1E1D]/85 hover:text-[#0D2B22] hover:border-[#C89D46]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenDeveloper}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold tracking-[0.14em] uppercase border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                isHeroTop
                  ? 'bg-[#C89D46] border-[#F8F5EE]/50 text-[#081C15] hover:bg-[#d8ae58] hover:scale-[1.02]'
                  : 'bg-[#0D2B22] border-[#C89D46] text-[#F8F5EE] hover:bg-[#164234] hover:scale-[1.02]'
              }`}
            >
              <Code2 className={`w-4 h-4 ${isHeroTop ? 'text-[#081C15]' : 'text-[#C89D46]'}`} />
              <span>DEVELOPER</span>
            </button>

            <div ref={currencyRef} className="relative">
              <button
                type="button"
                onClick={() => setCurrencyMenuOpen((o) => !o)}
                aria-expanded={currencyMenuOpen}
                aria-label="Select display currency"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isHeroTop
                    ? 'bg-white/10 border-white/25 text-white hover:border-[#C89D46]'
                    : 'bg-white border-[#DDD4C4] text-[#0D2B22] hover:border-[#C89D46]'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-[#C89D46]" />
                <span className="font-mono-data">{displayCurrency}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${currencyMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {currencyMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white text-[#1B1E1D] border border-[#DDD4C4] shadow-xl py-1.5 z-50">
                  <p className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#646873] border-b border-[#F1ECE2]">
                    Display Currency (ETB Demo Base)
                  </p>
                  {CURRENCY_OPTIONS.map((code) => {
                    const info = CURRENCY_LABELS[code];
                    const active = displayCurrency === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setDisplayCurrency(code);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          active ? 'bg-[#F8F5EE] text-[#0D2B22] font-semibold' : 'hover:bg-[#F8F5EE]/70 text-[#1B1E1D]'
                        }`}
                      >
                        <span>
                          <span className="font-mono-data mr-2">{info.code}</span>
                          <span className="text-[#646873]">— {info.name}</span>
                        </span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#C89D46]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {firebaseUser ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ type: 'account', tab: 'favorites' })}
                  className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    isHeroTop ? 'text-white/90 hover:text-white' : 'text-[#1B1E1D] hover:text-[#B65B3A]'
                  }`}
                >
                  <UserIcon className="w-4 h-4 text-[#C89D46]" />
                  <span className="max-w-[100px] truncate">{userProfile?.displayName || 'Account'}</span>
                </button>
                {(isAdmin || isAgent) && (
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'admin', tab: 'overview' })}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#C89D46] text-[#081C15] hover:bg-[#d6ac58] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{isAdmin ? 'CMS & Admin' : 'Agent Studio'}</span>
                  </button>
                )}
                {!isAdmin && !isAgent && (
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: 'contact' })}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isHeroTop
                        ? 'bg-white text-[#0D2B22] hover:bg-[#F8F5EE]'
                        : 'bg-[#0D2B22] text-white hover:bg-[#164234]'
                    }`}
                  >
                    Demo Desk
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className={`text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    isHeroTop ? 'text-white/90 hover:text-white' : 'text-[#1B1E1D] hover:text-[#B65B3A]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'page', slug: 'contact' })}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isHeroTop
                      ? 'bg-white text-[#0D2B22] hover:bg-[#F8F5EE]'
                      : 'bg-[#0D2B22] text-white hover:bg-[#164234]'
                  }`}
                >
                  Demo Desk
                </button>
              </div>
            )}
          </div>

          <div className="flex xl:hidden items-center gap-2">
            <button
              type="button"
              onClick={onOpenDeveloper}
              className={`md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold tracking-[0.12em] uppercase border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isHeroTop
                  ? 'bg-[#C89D46] border-[#F8F5EE]/50 text-[#081C15]'
                  : 'bg-[#0D2B22] border-[#C89D46] text-[#F8F5EE]'
              }`}
            >
              <Code2 className={`w-3.5 h-3.5 ${isHeroTop ? 'text-[#081C15]' : 'text-[#C89D46]'}`} />
              <span>DEVELOPER</span>
            </button>
            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
              aria-label="Currency selector"
              className={`md:hidden px-2.5 py-1 rounded-full text-xs font-mono-data font-semibold border cursor-pointer ${
                isHeroTop
                  ? 'bg-[#081C15]/80 text-white border-white/25'
                  : 'bg-white text-[#0D2B22] border-[#DDD4C4]'
              }`}
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c} value={c} className="text-[#0D2B22] bg-white">
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="p-2 cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="xl:hidden bg-[#F8F5EE] text-[#0D2B22] border-t border-[#DDD4C4] px-6 py-5 space-y-4 shadow-xl">
            <div className="grid grid-cols-2 gap-3">
              {headerLinks.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className="text-left py-2 text-sm font-medium text-[#1B1E1D] hover:text-[#B65B3A] border-b border-[#DDD4C4]/70 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#646873]">Currency</span>
              <div className="inline-flex rounded-full border border-[#DDD4C4] bg-white p-0.5">
                {CURRENCY_OPTIONS.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setDisplayCurrency(code)}
                    className={`px-3 py-1 rounded-full text-xs font-mono-data font-semibold cursor-pointer ${
                      displayCurrency === code ? 'bg-[#0D2B22] text-white' : 'text-[#646873]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {firebaseUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate({ type: 'account', tab: 'favorites' });
                    }}
                    className="px-4 py-2.5 rounded-full text-xs font-semibold border border-[#0D2B22] text-[#0D2B22] cursor-pointer whitespace-nowrap"
                  >
                    My Account
                  </button>
                  {(isAdmin || isAgent) && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate({ type: 'admin', tab: 'overview' });
                      }}
                      className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[#C89D46] text-[#081C15] cursor-pointer whitespace-nowrap"
                    >
                      {isAdmin ? 'CMS & Admin' : 'Agent Studio'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void signOutUser();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs text-[#646873] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-full text-xs font-semibold border border-[#0D2B22] text-[#0D2B22] cursor-pointer whitespace-nowrap"
                  >
                    Login with Google
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate({ type: 'page', slug: 'contact' });
                    }}
                    className="px-4 py-2.5 rounded-full text-xs font-semibold bg-[#0D2B22] text-white cursor-pointer whitespace-nowrap"
                  >
                    Demo Desk
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDeveloper();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold tracking-wider uppercase bg-[#C89D46] text-[#081C15] cursor-pointer whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>DEVELOPER</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

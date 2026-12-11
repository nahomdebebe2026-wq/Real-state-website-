import React, { useEffect, useState } from 'react';
import { Calendar, Heart, LogOut, Mail, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { CurrencyCode } from '../../types';
import { PropertyCard } from '../properties/PropertyCard';
import { updateViewingRequestStatus } from '../../services/firestoreService';
import { CURRENCY_LABELS, formatTimestamp } from '../../utils/formatters';
import { normalizeDisplayCurrency } from '../../services/exchangeRateService';

export function AccountPortal({ initialTab = 'favorites' }: { initialTab?: 'profile' | 'favorites' | 'inquiries' | 'viewings' }) {
  const { firebaseUser, userProfile, role, isAdmin, isAgent, setAuthModalOpen, signOutUser, updateProfileInfo } = useAuth();
  const { properties, favoriteIds, inquiries, viewingRequests, navigate, showToast, refreshUserData } = usePlatform();

  const [tab, setTab] = useState<'profile' | 'favorites' | 'inquiries' | 'viewings'>(initialTab);
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>(
    normalizeDisplayCurrency(userProfile?.preferredCurrency)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setPreferredCurrency(normalizeDisplayCurrency(userProfile.preferredCurrency));
    }
  }, [userProfile]);

  if (!firebaseUser) {
    return (
      <div className="pt-32 pb-24 max-w-xl mx-auto px-6 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#0D2B22] mb-3">Client Portal</h1>
        <p className="text-sm text-[#4A4F5A] mb-6">
          Sign in with Google to access saved Ethiopian properties, inquiries, viewing appointments, and currency preferences.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 rounded-full bg-[#0D2B22] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const savedProperties = properties.filter((p) => favoriteIds.has(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfileInfo({ displayName, phone, preferredCurrency });
      showToast('Profile preferences saved.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelViewing = async (id: string) => {
    try {
      await updateViewingRequestStatus(id, 'cancelled');
      await refreshUserData();
      showToast('Viewing request cancelled.', 'info');
    } catch {
      showToast('Unable to cancel viewing.', 'error');
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#F8F5EE] min-h-screen">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
        <div className="bg-white rounded-3xl border border-[#DDD4C4] p-6 sm:p-8 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B65B3A] mb-1">
              Account · {role}
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#0D2B22]">
              {userProfile?.displayName || firebaseUser.displayName || 'ESTATELY Member'}
            </h1>
            <p className="text-xs text-[#646873] mt-0.5">{firebaseUser.email}</p>
            <p className="text-[11px] text-[#B65B3A] mt-2">
              Demo Portal Notice: Saved listings, sample inquiries, and viewing requests showcase platform workflows using fictional property data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {(isAdmin || isAgent) && (
              <button
                type="button"
                onClick={() => navigate({ type: 'admin', tab: 'overview' })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#C89D46] text-[#081C15] text-xs font-semibold cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>{isAdmin ? 'Open Admin & CMS' : 'Open Advisor Studio'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#DDD4C4] text-xs font-semibold text-[#0D2B22] hover:border-[#0D2B22] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8 border-b border-[#DDD4C4] pb-4">
          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'favorites' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#0D2B22] border border-[#DDD4C4]'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>Saved ({savedProperties.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('inquiries')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'inquiries' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#0D2B22] border border-[#DDD4C4]'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>Inquiries ({inquiries.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('viewings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'viewings' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#0D2B22] border border-[#DDD4C4]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>Viewing Requests ({viewingRequests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              tab === 'profile' ? 'bg-[#0D2B22] text-white' : 'bg-white text-[#0D2B22] border border-[#DDD4C4]'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 text-[#C89D46]" />
            <span>Profile</span>
          </button>
        </div>

        {tab === 'favorites' && (
          <div>
            {savedProperties.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#DDD4C4] p-12 text-center">
                <h2 className="font-display text-2xl font-semibold text-[#0D2B22] mb-2">
                  No Saved Properties Yet
                </h2>
                <p className="text-sm text-[#646873] mb-6">
                  Bookmark Ethiopian listings from the marketplace to compare ETB pricing and revisit 3D models.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ type: 'explore' })}
                  className="px-6 py-2.5 rounded-full bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                >
                  Explore Marketplace
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {savedProperties.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'inquiries' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#DDD4C4] p-10 text-center text-sm text-[#646873]">
                You have not submitted any property inquiries yet.
              </div>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="bg-white rounded-2xl border border-[#DDD4C4] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#646873] mb-1">
                      <span className="font-semibold uppercase text-[#0D2B22]">{inq.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(inq.createdAt)}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#0D2B22]">{inq.propertyTitle}</h3>
                    <p className="text-sm text-[#4A4F5A] mt-1">{inq.message}</p>
                    {inq.agentNotes && (
                      <p className="text-xs text-[#0D2B22] mt-2 bg-[#F8F5EE] rounded-xl p-2.5 border border-[#E7E0D3]">
                        Advisor Note: {inq.agentNotes}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'property', propertyId: inq.propertyId })}
                    className="px-4 py-2 rounded-full border border-[#0D2B22] text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    View Property
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'viewings' && (
          <div className="space-y-4">
            {viewingRequests.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#DDD4C4] p-10 text-center text-sm text-[#646873]">
                No viewing appointments scheduled yet.
              </div>
            ) : (
              viewingRequests.map((vr) => (
                <div
                  key={vr.id}
                  className="bg-white rounded-2xl border border-[#DDD4C4] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#646873] mb-1">
                      <span className="font-semibold uppercase text-[#0D2B22]">{vr.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-data">
                        {vr.preferredDate} at {vr.preferredTime}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vr.viewingMode === 'in-person' ? 'In-Person' : 'Private Video'}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#0D2B22]">{vr.propertyTitle}</h3>
                    {vr.notes && <p className="text-sm text-[#4A4F5A] mt-1">{vr.notes}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate({ type: 'property', propertyId: vr.propertyId })}
                      className="px-4 py-2 rounded-full border border-[#DDD4C4] text-xs font-semibold cursor-pointer"
                    >
                      Listing
                    </button>
                    {vr.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelViewing(vr.id)}
                        className="px-4 py-2 rounded-full border border-red-300 text-red-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl border border-[#DDD4C4] p-8 max-w-xl space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Profile & Currency Preferences</h2>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0000000000"
                className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                Preferred Display Currency
              </label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
              >
                {(['ETB', 'USD', 'EUR'] as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {code} — {CURRENCY_LABELS[code].name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-full bg-[#0D2B22] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

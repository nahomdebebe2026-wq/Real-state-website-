import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { useAuth } from '../../context/AuthContext';
import { SafeImage } from '../common/SafeImage';
import { createInquiry } from '../../services/firestoreService';

export function DynamicCmsPage({ slug }: { slug: string }) {
  const { pages, allPages, effectiveSettings, properties, agents, navigate, showToast, refreshUserData } = usePlatform();
  const { firebaseUser, userProfile, isAdmin, setAuthModalOpen } = useAuth();

  const pool = isAdmin && allPages.length > 0 ? allPages : pages;
  const page = pool.find((p) => p.slug === slug);

  const [contactName, setContactName] = useState(userProfile?.displayName || '');
  const [contactEmail, setContactEmail] = useState(userProfile?.email || '');
  const [contactPhone, setContactPhone] = useState(userProfile?.phone || '');
  const [contactPropertyId, setContactPropertyId] = useState(properties[0]?.id || '');
  const [contactMessage, setContactMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  if (!page) {
    return (
      <div className="pt-32 pb-24 max-w-3xl mx-auto px-6 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#0D2B22] mb-3">Page Not Found</h1>
        <p className="text-sm text-[#646873] mb-6">
          The requested page ({slug}) is unpublished or does not exist.
        </p>
        <button
          type="button"
          onClick={() => navigate({ type: 'home' })}
          className="px-6 py-3 rounded-full bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
        >
          Return Home
        </button>
      </div>
    );
  }

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      setAuthModalOpen(true);
      showToast('Please sign in with Google to submit a demo inquiry.', 'info');
      return;
    }
    const targetProp = properties.find((p) => p.id === contactPropertyId) || properties[0];
    if (!targetProp) {
      showToast('No active reference property found to attach inquiry.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await createInquiry({
        propertyId: targetProp.id,
        propertyTitle: `Advisory Request (${targetProp.title})`,
        propertyReference: targetProp.reference,
        userId: firebaseUser.uid,
        agentId: targetProp.agentId || agents[0]?.id || 'agent_selamawit_tadesse',
        agentUid: targetProp.agentUid || 'sample_agent_selamawit',
        customerName: contactName || firebaseUser.displayName || 'Client',
        customerEmail: contactEmail || firebaseUser.email || '',
        customerPhone: contactPhone,
        message: contactMessage,
      });
      setSent(true);
      setContactMessage('');
      await refreshUserData();
      showToast('Your message has been routed to our advisory desk.', 'success');
    } catch (error) {
      console.error(error);
      showToast('Ensure sample catalog is published to Firestore before submitting.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-16 pb-24 bg-[#F8F5EE] min-h-screen">
      <section className="relative bg-[#0D2B22] text-white pt-20 pb-24 overflow-hidden">
        {page.heroImageUrl && (
          <>
            <SafeImage
              src={page.heroImageUrl}
              alt={page.title}
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#081C15] via-[#0D2B22]/70 to-[#081C15]/60" />
          </>
        )}
        <div className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#C89D46] mb-2">
              {effectiveSettings.brandName} · {page.status === 'draft' ? 'Draft Preview' : 'Editorial'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold mb-4 text-balance">
              {page.title}
            </h1>
            <p className="text-base sm:text-lg text-[#F8F5EE]/85 leading-relaxed">{page.description}</p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 leading-none pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 1440 42" className="w-full h-7 sm:h-10 fill-[#F8F5EE]" preserveAspectRatio="none">
            <path d="M0,12 C420,44 980,0 1440,30 L1440,42 L0,42 Z" />
          </svg>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 py-14 space-y-10">
        {page.sections.map((sec) => (
          <section key={sec.id} className="bg-white rounded-3xl border border-[#DDD4C4] p-8 sm:p-10">
            {sec.imageUrl && sec.layout !== 'text-only' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className={`lg:col-span-6 ${sec.layout === 'image-left' ? 'lg:order-2' : ''}`}>
                  <h2 className="font-display text-3xl font-semibold text-[#0D2B22] mb-4">{sec.heading}</h2>
                  <p className="text-base text-[#4A4F5A] leading-relaxed whitespace-pre-line">{sec.body}</p>
                </div>
                <div
                  className={`lg:col-span-6 h-72 sm:h-80 rounded-2xl overflow-hidden border border-[#DDD4C4] ${
                    sec.layout === 'image-left' ? 'lg:order-1' : ''
                  }`}
                >
                  <SafeImage src={sec.imageUrl} alt={sec.heading} className="w-full h-full object-cover" />
                </div>
              </div>
            ) : (
              <div className="max-w-3xl">
                <h2 className="font-display text-3xl font-semibold text-[#0D2B22] mb-4">{sec.heading}</h2>
                <p className="text-base text-[#4A4F5A] leading-relaxed whitespace-pre-line">{sec.body}</p>
              </div>
            )}
          </section>
        ))}

        {slug === 'contact' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-[#0D2B22] text-white p-8 flex flex-col justify-between lalibela-lattice-dark">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C89D46] mb-2">
                  Demo Inquiry Desk
                </p>
                <h2 className="font-display text-3xl font-semibold mb-4">
                  Inquire or Test a Demo Listing Brief
                </h2>
                <p className="text-sm text-white/75 leading-relaxed mb-8">
                  Demonstration workflow showcasing inquiry routing for illustrative Ethiopian sample listings across Addis Ababa, Hawassa, Bishoftu, Bahir Dar, and Adama.
                </p>
              </div>
              <div className="space-y-4 text-sm text-white/85 pt-6 border-t border-white/15">
                <p className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#C89D46]" />
                  <span>{effectiveSettings.contactEmail || 'nahomdebebe2026@gmail.com'}</span>
                </p>
                <p className="flex items-center gap-3 tabular-nums">
                  <Phone className="w-4 h-4 text-[#C89D46]" />
                  <span>0000000000</span>
                </p>
                <p className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#C89D46]" />
                  <span>Demo Address — Not a Real Location</span>
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#DDD4C4] p-8">
              <div className="mb-5 rounded-2xl border border-[#C89D46]/45 bg-[#FFFDF8] px-4 py-3 text-xs text-[#4A4F5A] leading-relaxed">
                <strong className="text-[#0D2B22]">Demo Form Notice:</strong> This form demonstrates UI and Firestore workflow behavior using fictional sample properties only. No real agents, brokers, or properties are contacted.
              </div>
              {sent ? (
                <div className="p-6 rounded-2xl bg-[#F8F5EE] border border-[#C89D46] flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#C89D46] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#0D2B22] mb-1">
                      Demo Inquiry Recorded
                    </h3>
                    <p className="text-sm text-[#4A4F5A]">
                      You can review the status of your sample inquiry anytime inside My Account.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Demo Visitor"
                        className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="nahomdebebe2026@gmail.com"
                        className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="0000000000"
                        className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                        Reference Sample Listing
                      </label>
                      <select
                        value={contactPropertyId}
                        onChange={(e) => setContactPropertyId(e.target.value)}
                        className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                      >
                        {properties.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.reference} — {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#646873] mb-1.5">
                      Sample Inquiry Notes
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Enter sample notes to test inquiry submission workflow..."
                      className="w-full rounded-xl px-3.5 py-2.5 bg-[#F8F5EE] border border-[#DDD4C4] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-full bg-[#0D2B22] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#164234] cursor-pointer"
                  >
                    {submitting ? 'Sending...' : firebaseUser ? 'Submit Demo Request' : 'Sign In & Submit'}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

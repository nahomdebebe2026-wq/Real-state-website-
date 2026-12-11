import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { SafeImage } from '../common/SafeImage';
import { PropertyCard } from '../properties/PropertyCard';

export function AgentsDirectoryPage() {
  const { agents, properties } = usePlatform();
  const activeAgents = agents.filter((a) => a.active);

  return (
    <div className="pt-28 pb-24 bg-[#F8F5EE] min-h-screen">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10">
        <div className="max-w-3xl pb-10 border-b border-[#DDD4C4] mb-12">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#B65B3A] mb-2">
            Fictional Demo Profiles
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#0D2B22] mb-3">
            Sample Advisor Directory (Fictional Demo)
          </h1>
          <p className="text-base text-[#4A4F5A] leading-relaxed mb-5">
            Illustrative sample advisor profiles demonstrating residential, commercial, and portfolio routing workflows across Ethiopia.
          </p>
          <div className="rounded-2xl border border-[#C89D46]/45 bg-[#FFFDF8] px-4 py-3 text-xs text-[#4A4F5A] leading-relaxed">
            <strong className="text-[#0D2B22]">Demonstration Notice:</strong> All advisor profiles, listings, prices, locations, and contact details shown here are completely fictional and provided solely for platform demonstration.
          </div>
        </div>

        <div className="space-y-12">
          {activeAgents.map((agent) => {
            const agentListings = properties.filter((p) => p.agentId === agent.id);
            const displayEmail = agent.isSample ? 'nahomdebebe2026@gmail.com' : agent.email;
            const displayPhone = agent.isSample ? '0000000000' : agent.phone;
            return (
              <section key={agent.id} className="bg-white rounded-3xl border border-[#DDD4C4] p-6 sm:p-8 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-5">
                    <div className="w-36 h-44 sm:w-44 sm:h-52 rounded-t-full rounded-b-2xl overflow-hidden border border-[#DDD4C4] shrink-0">
                      <SafeImage src={agent.photoUrl} alt={agent.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F8F5EE] border border-[#C89D46]/45 text-[10px] font-semibold uppercase tracking-wider text-[#B65B3A] mb-2">
                        Fictional Sample Profile
                      </span>
                      <h2 className="font-display text-3xl font-semibold text-[#0D2B22]">{agent.name}</h2>
                      <p className="text-xs font-medium text-[#B65B3A] mb-3">{agent.title}</p>
                      <p className="text-sm text-[#4A4F5A] leading-relaxed mb-4">{agent.bio}</p>
                      <div className="space-y-2 text-xs text-[#4A4F5A]">
                        <p className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#C89D46]" />
                          <span>{agent.city} (Illustrative Region)</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#C89D46]" />
                          <span>{displayEmail}</span>
                        </p>
                        <p className="flex items-center gap-2 tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-[#C89D46]" />
                          <span>{displayPhone}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-[#C89D46]" />
                          <span>{agent.languages.join(', ')}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#646873] mb-4">
                      Assigned Sample Listings ({agentListings.length})
                    </h3>
                    {agentListings.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {agentListings.slice(0, 2).map((prop) => (
                          <PropertyCard key={prop.id} property={prop} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#646873] py-6 rounded-2xl border border-[#DDD4C4] px-4 bg-[#F8F5EE]">
                        Sample advisor profile ready to represent newly published Ethiopian listings.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

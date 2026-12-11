import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  Compass,
  Database,
  FileText,
  Image,
  LayoutDashboard,
  Mail,
  Menu as MenuIcon,
  Palette,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import { ActivityLog, UserProfile, UserRole } from '../../types';
import {
  deleteCategory,
  fetchActivityLogs,
  fetchAllUsersAdmin,
  publishSampleCatalogToFirestore,
  saveAgentProfile,
  saveCategory,
  saveLocation,
  saveTestimonial,
  updateInquiryStatus,
  updateUserRoleAdmin,
  updateViewingRequestStatus,
} from '../../services/firestoreService';
import { formatTimestamp, generateId } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';
import { GENERATED_IMAGES } from '../../data/seedData';
import { PropertyManagerPanel } from './PropertyManagerPanel';
import {
  BrandingSettingsPanel,
  HomepageCmsPanel,
  MediaLibraryPanel,
  NavigationCmsPanel,
  PagesSeoCmsPanel,
} from './CmsBuilderPanel';

type AdminTab =
  | 'overview'
  | 'properties'
  | 'inquiries'
  | 'homepage'
  | 'pages'
  | 'navigation'
  | 'branding'
  | 'media'
  | 'directory';

export function AdminCmsDashboard({ initialTab = 'overview' }: { initialTab?: string }) {
  const { firebaseUser, userProfile, isAdmin, isAgent, setAuthModalOpen } = useAuth();
  const {
    properties,
    allManageableProperties,
    agents,
    locations,
    testimonials,
    allTestimonials,
    inquiries,
    viewingRequests,
    categories,
    usingSampleFallback,
    refreshCatalog,
    refreshUserData,
    showToast,
  } = usePlatform();

  const [tab, setTab] = useState<AdminTab>((initialTab as AdminTab) || 'overview');
  const [seeding, setSeeding] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentTitle, setNewAgentTitle] = useState('Demo Advisor Profile (Sample)');
  const [newAgentCity, setNewAgentCity] = useState('Addis Ababa');
  const [newAgentEmail, setNewAgentEmail] = useState('');
  const [newLocCity, setNewLocCity] = useState('');
  const [newLocCountry, setNewLocCountry] = useState('Ethiopia');
  const [newLocNeighborhood, setNewLocNeighborhood] = useState('');
  const [newTestAuthor, setNewTestAuthor] = useState('');
  const [newTestRole, setNewTestRole] = useState('');
  const [newTestQuote, setNewTestQuote] = useState('');

  useEffect(() => {
    if (isAdmin && tab === 'directory') {
      fetchAllUsersAdmin().then(setUsers).catch(() => {});
    }
    if (isAdmin && tab === 'overview') {
      fetchActivityLogs().then(setLogs).catch(() => {});
    }
  }, [isAdmin, tab]);

  if (!firebaseUser || (!isAdmin && !isAgent)) {
    return (
      <div className="pt-32 pb-24 max-w-xl mx-auto px-6 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#0D2B22] mb-3">
          Authorized Workspace
        </h1>
        <p className="text-sm text-[#4A4F5A] mb-6">
          Sign in with an Administrator or Advisor account to access property management and CMS tools.
        </p>
        {!firebaseUser && (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-6 py-3 bg-[#0D2B22] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            Sign In with Google
          </button>
        )}
      </div>
    );
  }

  const actorName = userProfile?.displayName || firebaseUser.email || 'Admin';
  const managedProps = allManageableProperties.length > 0 ? allManageableProperties : properties;

  const handleSeedFirestore = async () => {
    setSeeding(true);
    try {
      await publishSampleCatalogToFirestore(firebaseUser.uid, actorName);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Sample catalog, CMS pages, and homepage sections published to Firestore.', 'success');
    } catch (error) {
      console.error(error);
      showToast('Could not initialize sample catalog.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'properties', label: 'Properties', icon: Building2 },
    { id: 'inquiries', label: 'Inquiries & Viewings', icon: Mail },
    { id: 'homepage', label: 'Homepage CMS', icon: Compass, adminOnly: true },
    { id: 'pages', label: 'Pages & SEO', icon: FileText, adminOnly: true },
    { id: 'navigation', label: 'Navigation Menus', icon: MenuIcon, adminOnly: true },
    { id: 'branding', label: 'Site Branding', icon: Palette, adminOnly: true },
    { id: 'media', label: 'Media Library', icon: Image },
    { id: 'directory', label: 'Users & Directory', icon: Users, adminOnly: true },
  ];

  const visibleTabs = navItems.filter((n) => !n.adminOnly || isAdmin);

  return (
    <div className="pt-20 pb-20 min-h-screen bg-[#F8F5EE]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3 bg-[#0D2B22] text-white p-5 border border-[#0D2B22]">
            <div className="pb-4 mb-4 border-b border-white/15">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C89D46] font-semibold">
                {isAdmin ? 'Administrator CMS' : 'Advisor Workspace'}
              </p>
              <p className="font-display text-2xl font-semibold mt-0.5 truncate">{actorName}</p>
            </div>
            <nav className="space-y-1">
              {visibleTabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C89D46] text-[#0D2B22] font-semibold'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="lg:col-span-9 space-y-6">
            {tab === 'overview' && (
              <div className="space-y-6">
                {isAdmin && usingSampleFallback && (
                  <div className="bg-white border border-[#C89D46] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">
                        Publish Fictional Ethiopian Demo Catalog to Firestore
                      </h2>
                      <p className="text-xs text-[#4A4F5A] mt-1">
                        Your Firestore database is ready. Publish all 14 fictional demo properties (Demo Locations 01–14, ETB display values), regional showcase cards, categories, CMS pages, and navigation links.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => void handleSeedFirestore()}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#0D2B22] text-white rounded-full text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <Database className="w-4 h-4 text-[#C89D46]" />
                      <span>{seeding ? 'Publishing...' : 'Publish Demo Catalog'}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                  <div className="bg-white border border-[#E7E0D3] p-5">
                    <p className="text-xs text-[#646873]">Managed Properties</p>
                    <p className="font-mono-data text-3xl font-semibold text-[#0D2B22] mt-1">
                      {managedProps.length}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E7E0D3] p-5">
                    <p className="text-xs text-[#646873]">Published Listings</p>
                    <p className="font-mono-data text-3xl font-semibold text-[#0D2B22] mt-1">
                      {managedProps.filter((p) => p.status === 'published').length}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E7E0D3] p-5">
                    <p className="text-xs text-[#646873]">Active Inquiries</p>
                    <p className="font-mono-data text-3xl font-semibold text-[#0D2B22] mt-1">
                      {inquiries.length}
                    </p>
                  </div>
                  <div className="bg-white border border-[#E7E0D3] p-5">
                    <p className="text-xs text-[#646873]">Viewing Requests</p>
                    <p className="font-mono-data text-3xl font-semibold text-[#0D2B22] mt-1">
                      {viewingRequests.length}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="bg-white border border-[#E7E0D3] p-6">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#E7E0D3]">
                      <Activity className="w-4 h-4 text-[#C89D46]" />
                      <h3 className="font-display text-xl font-semibold text-[#0D2B22]">Recent Platform Activity</h3>
                    </div>
                    {logs.length === 0 ? (
                      <p className="text-xs text-[#646873]">Activity logs will appear here as properties and CMS pages are updated.</p>
                    ) : (
                      <div className="divide-y divide-[#E7E0D3] text-xs">
                        {logs.slice(0, 10).map((log) => (
                          <div key={log.id} className="py-2.5 flex items-center justify-between gap-4">
                            <div>
                              <span className="font-semibold text-[#0D2B22]">{log.actorName}</span>
                              <span className="mx-2 text-[#646873]">·</span>
                              <span className="text-[#4A4F5A]">{log.summary}</span>
                            </div>
                            <span className="font-mono-data text-[#646873] shrink-0">
                              {formatTimestamp(log.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'properties' && <PropertyManagerPanel />}

            {tab === 'inquiries' && (
              <div className="space-y-8">
                <div className="bg-white border border-[#E7E0D3] p-6">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22] mb-4 flex items-center gap-2">
                    <Mail className="w-5 h-5 text-[#C89D46]" />
                    <span>Customer Inquiries ({inquiries.length})</span>
                  </h2>
                  {inquiries.length === 0 ? (
                    <p className="text-xs text-[#646873]">No inquiries received yet.</p>
                  ) : (
                    <div className="divide-y divide-[#E7E0D3]">
                      {inquiries.map((inq) => (
                        <div key={inq.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-[#0D2B22] text-sm">{inq.propertyTitle}</p>
                            <p className="text-[#646873]">
                              From {inq.customerName} ({inq.customerEmail}) · Status: <strong className="uppercase text-[#0D2B22]">{inq.status}</strong>
                            </p>
                            <p className="text-[#4A4F5A] mt-1">{inq.message}</p>
                          </div>
                          {inq.status !== 'closed' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateInquiryStatus(inq.id, 'replied', 'Advisor contacted client.');
                                    await refreshUserData();
                                    showToast('Marked as replied.', 'success');
                                  } catch {
                                    showToast('Could not update inquiry status.', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 border border-[#0D2B22] text-xs font-semibold cursor-pointer"
                              >
                                Mark Replied
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateInquiryStatus(inq.id, 'closed', 'Inquiry resolved.');
                                    await refreshUserData();
                                    showToast('Inquiry closed.', 'info');
                                  } catch {
                                    showToast('Could not close inquiry.', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                              >
                                Close
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#E7E0D3] p-6">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22] mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#C89D46]" />
                    <span>Viewing Requests ({viewingRequests.length})</span>
                  </h2>
                  {viewingRequests.length === 0 ? (
                    <p className="text-xs text-[#646873]">No viewing requests scheduled yet.</p>
                  ) : (
                    <div className="divide-y divide-[#E7E0D3]">
                      {viewingRequests.map((vr) => (
                        <div key={vr.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                          <div>
                            <p className="font-semibold text-[#0D2B22] text-sm">{vr.propertyTitle}</p>
                            <p className="text-[#646873]">
                              {vr.customerName} ({vr.customerEmail}) · <span className="font-mono-data">{vr.preferredDate} {vr.preferredTime}</span> · {vr.viewingMode}
                            </p>
                            <p className="uppercase font-semibold text-[#C89D46] mt-0.5">{vr.status}</p>
                          </div>
                          {vr.status !== 'completed' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateViewingRequestStatus(vr.id, 'confirmed');
                                    await refreshUserData();
                                    showToast('Viewing confirmed.', 'success');
                                  } catch {
                                    showToast('Could not confirm viewing request.', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 border border-[#0D2B22] text-xs font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateViewingRequestStatus(vr.id, 'completed');
                                    await refreshUserData();
                                    showToast('Viewing completed.', 'success');
                                  } catch {
                                    showToast('Could not update viewing request.', 'error');
                                  }
                                }}
                                className="px-3 py-1.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                              >
                                Complete
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'homepage' && isAdmin && <HomepageCmsPanel />}
            {tab === 'pages' && isAdmin && <PagesSeoCmsPanel />}
            {tab === 'navigation' && isAdmin && <NavigationCmsPanel />}
            {tab === 'branding' && isAdmin && <BrandingSettingsPanel />}
            {tab === 'media' && <MediaLibraryPanel />}

            {tab === 'directory' && isAdmin && (
              <div className="space-y-8">
                <div className="bg-white border border-[#E7E0D3] p-6">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22] mb-4">
                    User Accounts & Role Permissions
                  </h2>
                  <div className="divide-y divide-[#E7E0D3] text-xs">
                    {users.length === 0 ? (
                      <p className="py-3 text-[#646873]">Registered user accounts appear here after sign-in.</p>
                    ) : (
                      users.map((u) => (
                        <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <p className="font-semibold text-[#0D2B22]">{u.displayName}</p>
                            <p className="text-[#646873]">{u.email}</p>
                          </div>
                          <select
                            value={u.role}
                            onChange={async (e) => {
                              const nextRole = e.target.value as UserRole;
                              try {
                                await updateUserRoleAdmin(u.uid, nextRole);
                                setUsers((prev) =>
                                  prev.map((item) => (item.uid === u.uid ? { ...item, role: nextRole } : item))
                                );
                                showToast(`Updated ${u.displayName} role.`, 'success');
                              } catch {
                                showToast('Failed to update user role.', 'error');
                              }
                            }}
                            className="px-3 py-1.5 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                          >
                            <option value="customer">Customer</option>
                            <option value="agent">Agent</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#E7E0D3] p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Property Categories</h2>
                  <div className="flex flex-wrap gap-3">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category name"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm flex-1 max-w-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newCatName.trim()) return;
                        try {
                          await saveCategory({
                            id: generateId('cat'),
                            name: newCatName.trim(),
                            slug: newCatName.trim().toLowerCase().replace(/\s+/g, '-'),
                            description: 'Curated property category.',
                            order: categories.length + 1,
                            visible: true,
                          });
                          setNewCatName('');
                          await refreshCatalog();
                          showToast('Category saved.', 'success');
                        } catch {
                          showToast('Failed to save category.', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Category
                    </button>
                  </div>
                  <div className="divide-y divide-[#E7E0D3] text-xs">
                    {categories.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="font-medium text-[#0D2B22]">{c.name}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await saveCategory({ ...c, visible: !c.visible });
                                await refreshCatalog();
                                showToast(`Category ${c.visible ? 'hidden' : 'shown'}.`, 'info');
                              } catch {
                                showToast('Failed to update category.', 'error');
                              }
                            }}
                            className="px-2.5 py-1 border border-[#E7E0D3] cursor-pointer"
                          >
                            {c.visible ? 'Visible' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteCategory(c.id);
                                await refreshCatalog();
                                showToast('Category removed.', 'info');
                              } catch {
                                showToast('Failed to remove category.', 'error');
                              }
                            }}
                            className="px-2.5 py-1 border border-[#E7E0D3] text-red-700 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#E7E0D3] p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Advisors & Agents</h2>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={newAgentName}
                      onChange={(e) => setNewAgentName(e.target.value)}
                      placeholder="Advisor full name"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <input
                      type="text"
                      value={newAgentTitle}
                      onChange={(e) => setNewAgentTitle(e.target.value)}
                      placeholder="Role / Title"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <input
                      type="text"
                      value={newAgentCity}
                      onChange={(e) => setNewAgentCity(e.target.value)}
                      placeholder="City"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={newAgentEmail}
                        onChange={(e) => setNewAgentEmail(e.target.value)}
                        placeholder="nahomdebebe2026@gmail.com"
                        className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!newAgentName.trim()) return;
                          try {
                            await saveAgentProfile({
                              id: generateId('agent'),
                              uid: firebaseUser.uid,
                              name: newAgentName.trim(),
                              title: newAgentTitle.trim() || 'Demo Advisor Profile (Sample)',
                              bio: 'Fictional sample advisor profile demonstrating property routing in ESTATELY.',
                              email: newAgentEmail.trim() || 'nahomdebebe2026@gmail.com',
                              phone: '0000000000',
                              photoUrl: GENERATED_IMAGES.advisorPortrait,
                              specialties: ['Luxury Villas', 'Demo Showcase'],
                              languages: ['Amharic', 'English'],
                              city: newAgentCity.trim() || 'Addis Ababa',
                              active: true,
                              isSample: true,
                            });
                            setNewAgentName('');
                            setNewAgentEmail('');
                            await refreshCatalog();
                            showToast('Demo advisor profile added.', 'success');
                          } catch {
                            showToast('Failed to add demo advisor.', 'error');
                          }
                        }}
                        className="px-4 py-2 bg-[#0D2B22] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-[#E7E0D3] text-xs">
                    {agents.map((ag) => (
                      <div key={ag.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 overflow-hidden border border-[#E7E0D3] shrink-0">
                            <SafeImage src={ag.photoUrl} alt={ag.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0D2B22] truncate">{ag.name}</p>
                            <p className="text-[#646873] truncate">{ag.title} · {ag.city}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await saveAgentProfile({ ...ag, active: !ag.active });
                              await refreshCatalog();
                              showToast(`Advisor ${ag.active ? 'hidden' : 'activated'}.`, 'info');
                            } catch {
                              showToast('Failed to update advisor profile.', 'error');
                            }
                          }}
                          className="px-3 py-1.5 border border-[#E7E0D3] cursor-pointer shrink-0"
                        >
                          {ag.active ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#E7E0D3] p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Illustrative Ethiopian Regions & Demo Zones</h2>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={newLocCity}
                      onChange={(e) => setNewLocCity(e.target.value)}
                      placeholder="Region (e.g. Hawassa)"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <input
                      type="text"
                      value={newLocCountry}
                      onChange={(e) => setNewLocCountry(e.target.value)}
                      placeholder="Country (Ethiopia)"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <input
                      type="text"
                      value={newLocNeighborhood}
                      onChange={(e) => setNewLocNeighborhood(e.target.value)}
                      placeholder="Demo Location 01"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newLocCity.trim() || !newLocCountry.trim()) return;
                        try {
                          await saveLocation({
                            id: generateId('loc'),
                            city: newLocCity.trim(),
                            country: newLocCountry.trim(),
                            neighborhood: newLocNeighborhood.trim(),
                            summary: 'Sample Ethiopian residential and commercial corridor.',
                            imageUrl: GENERATED_IMAGES.addisApartments,
                            featured: true,
                            order: locations.length + 1,
                          });
                          setNewLocCity('');
                          setNewLocCountry('Ethiopia');
                          setNewLocNeighborhood('');
                          await refreshCatalog();
                          showToast('Destination added.', 'success');
                        } catch {
                          showToast('Failed to add destination.', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Destination
                    </button>
                  </div>
                  <div className="divide-y divide-[#E7E0D3] text-xs">
                    {locations.map((loc) => (
                      <div key={loc.id} className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <span className="font-semibold text-[#0D2B22]">{loc.city}</span>
                          <span className="text-[#646873]"> · {loc.country} {loc.neighborhood ? `(${loc.neighborhood})` : ''}</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await saveLocation({ ...loc, featured: !loc.featured });
                              await refreshCatalog();
                              showToast('Destination updated.', 'info');
                            } catch {
                              showToast('Failed to update destination.', 'error');
                            }
                          }}
                          className="px-3 py-1 border border-[#E7E0D3] cursor-pointer"
                        >
                          {loc.featured ? 'Featured' : 'Hidden'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#E7E0D3] p-6 space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Client Testimonials</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={newTestAuthor}
                      onChange={(e) => setNewTestAuthor(e.target.value)}
                      placeholder="Author / Client Name"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <input
                      type="text"
                      value={newTestRole}
                      onChange={(e) => setNewTestRole(e.target.value)}
                      placeholder="Role / Acquisition Context"
                      className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newTestAuthor.trim() || !newTestQuote.trim()) return;
                        try {
                          await saveTestimonial({
                            id: generateId('test'),
                            authorName: newTestAuthor.trim(),
                            authorRole: newTestRole.trim() || 'Private Client',
                            location: '',
                            quote: newTestQuote.trim(),
                            published: true,
                            isSample: true,
                            order: (allTestimonials.length || testimonials.length) + 1,
                          });
                          setNewTestAuthor('');
                          setNewTestRole('');
                          setNewTestQuote('');
                          await Promise.all([refreshCatalog(), refreshUserData()]);
                          showToast('Testimonial saved.', 'success');
                        } catch {
                          showToast('Failed to save testimonial.', 'error');
                        }
                      }}
                      className="px-4 py-2 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Testimonial
                    </button>
                    <textarea
                      rows={2}
                      value={newTestQuote}
                      onChange={(e) => setNewTestQuote(e.target.value)}
                      placeholder="Client quote..."
                      className="md:col-span-3 px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
                    />
                  </div>
                  <div className="divide-y divide-[#E7E0D3] text-xs">
                    {(allTestimonials.length > 0 ? allTestimonials : testimonials).map((t) => (
                      <div key={t.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0D2B22]">{t.authorName} · {t.authorRole}</p>
                          <p className="text-[#4A4F5A] truncate">“{t.quote}”</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await saveTestimonial({ ...t, published: !t.published });
                              await Promise.all([refreshCatalog(), refreshUserData()]);
                              showToast('Testimonial visibility updated.', 'info');
                            } catch {
                              showToast('Failed to update testimonial.', 'error');
                            }
                          }}
                          className="px-3 py-1 border border-[#E7E0D3] cursor-pointer shrink-0"
                        >
                          {t.published ? 'Published' : 'Hidden'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

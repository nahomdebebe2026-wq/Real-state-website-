import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import {
  BackgroundTone,
  CmsPage,
  CmsPageSection,
  HomepageSection,
  HomepageSectionType,
  MediaAsset,
  NavigationMenuItem,
  SiteSettings,
} from '../../types';
import {
  deleteCmsPage,
  deleteHomepageSection,
  deleteMediaAsset,
  deleteNavMenuItem,
  fetchMediaLibrary,
  saveCmsPage,
  saveHomepageSection,
  saveMediaAsset,
  saveNavMenuItem,
  saveSiteSettings,
} from '../../services/firestoreService';
import { generateId, sanitizeSlug } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';
import { SAMPLE_MEDIA_ASSETS } from '../../data/seedData';

export function HomepageCmsPanel() {
  const { firebaseUser, userProfile } = useAuth();
  const {
    siteSettings,
    homepageSections,
    allHomepageSections,
    previewMode,
    setPreviewMode,
    setDraftSettings,
    setDraftSections,
    refreshCatalog,
    refreshUserData,
    showToast,
    navigate,
  } = usePlatform();

  const [localSettings, setLocalSettings] = useState<SiteSettings>(siteSettings);
  const [sections, setSections] = useState<HomepageSection[]>(
    allHomepageSections.length > 0 ? allHomepageSections : homepageSections
  );
  const [editingSection, setEditingSection] = useState<HomepageSection | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocalSettings(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    setSections(allHomepageSections.length > 0 ? allHomepageSections : homepageSections);
  }, [allHomepageSections, homepageSections]);

  if (!firebaseUser) return null;
  const actorName = userProfile?.displayName || firebaseUser.email || 'Admin';

  const handleTogglePreview = () => {
    const next = !previewMode;
    setDraftSettings(localSettings);
    setDraftSections(sections);
    setPreviewMode(next);
    if (next) {
      showToast('Preview mode enabled. Inspecting unpublished changes.', 'info');
      navigate({ type: 'home' });
    }
  };

  const handlePublishAll = async () => {
    setSaving(true);
    try {
      await saveSiteSettings(localSettings, firebaseUser.uid, actorName);
      for (let i = 0; i < sections.length; i++) {
        await saveHomepageSection({ ...sections[i], order: i + 1 }, false, firebaseUser.uid, actorName);
      }
      setPreviewMode(false);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Homepage configuration published to live site.', 'success');
    } catch {
      showToast('Failed to publish homepage changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    const reordered = next.map((s, idx) => ({ ...s, order: idx + 1 }));
    setSections(reordered);
    setDraftSections(reordered);
  };

  const addSection = () => {
    const created: HomepageSection = {
      id: generateId('sec'),
      type: 'customContent',
      eyebrow: 'Editorial Feature',
      title: 'New Custom Section',
      subtitle: 'Add a refined subtitle or narrative summary.',
      body: 'Custom content block managed directly through the ESTATELY CMS.',
      backgroundTone: 'white',
      maxItems: 4,
      order: sections.length + 1,
      visible: true,
    };
    setSections((prev) => [...prev, created]);
    setEditingSection(created);
  };

  const removeSection = async (id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
    try {
      await deleteHomepageSection(id);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Section removed.', 'info');
    } catch {
      // May not have been persisted yet
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#E7E0D3] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">
            Homepage & Section Builder
          </h2>
          <p className="text-xs text-[#646873]">
            Edit hero copy, toggle search visibility, add blocks, and preview before publishing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePreview}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#0D2B22] text-xs font-semibold text-[#0D2B22] cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#C89D46]" />
            <span>{previewMode ? 'Preview Active' : 'Preview Live Site'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handlePublishAll()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#C89D46]" />
            <span>{saving ? 'Publishing...' : 'Publish Homepage'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E7E0D3] p-6 space-y-5">
        <h3 className="font-display text-xl font-semibold text-[#0D2B22] border-b border-[#E7E0D3] pb-3">
          Hero Canvas & Search Bar
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Hero Main Headline</label>
            <input
              type="text"
              value={localSettings.heroHeadline}
              onChange={(e) => setLocalSettings({ ...localSettings, heroHeadline: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Hero Background Image URL</label>
            <input
              type="text"
              value={localSettings.heroImageUrl}
              onChange={(e) => setLocalSettings({ ...localSettings, heroImageUrl: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#646873] mb-1">Hero Description</label>
            <textarea
              rows={2}
              value={localSettings.heroSubtitle}
              onChange={(e) => setLocalSettings({ ...localSettings, heroSubtitle: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Promotional Top Banner Text</label>
            <input
              type="text"
              value={localSettings.promoBannerText || ''}
              onChange={(e) => setLocalSettings({ ...localSettings, promoBannerText: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-6 pt-5">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={localSettings.showHeroSearch}
                onChange={(e) => setLocalSettings({ ...localSettings, showHeroSearch: e.target.checked })}
              />
              Show Hero Search
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={localSettings.hero3DEnabled}
                onChange={(e) => setLocalSettings({ ...localSettings, hero3DEnabled: e.target.checked })}
              />
              Enable 3D Hero Scene
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(localSettings.promoBannerVisible)}
                onChange={(e) => setLocalSettings({ ...localSettings, promoBannerVisible: e.target.checked })}
              />
              Show Promo Banner
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E7E0D3] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E7E0D3] pb-3">
          <h3 className="font-display text-xl font-semibold text-[#0D2B22]">
            Ordered Homepage Sections ({sections.length})
          </h3>
          <button
            type="button"
            onClick={addSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#C89D46] text-[#0D2B22] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Section Block</span>
          </button>
        </div>

        <div className="space-y-3">
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="border border-[#E7E0D3] p-4 flex flex-wrap items-center justify-between gap-4 bg-[#F8F5EE]/50"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#C89D46] font-semibold">
                  {idx + 1}. {sec.type} · {sec.backgroundTone} · {sec.visible ? 'Visible' : 'Hidden'}
                </p>
                <p className="font-display text-lg font-semibold text-[#0D2B22]">{sec.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 bg-white border border-[#E7E0D3] disabled:opacity-35 cursor-pointer"
                  aria-label="Move section up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === sections.length - 1}
                  className="p-1.5 bg-white border border-[#E7E0D3] disabled:opacity-35 cursor-pointer"
                  aria-label="Move section down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSections((prev) =>
                      prev.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s))
                    )
                  }
                  className="px-3 py-1.5 bg-white border border-[#E7E0D3] text-xs font-medium cursor-pointer"
                >
                  {sec.visible ? 'Hide' : 'Show'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSection(sec)}
                  className="p-1.5 bg-white border border-[#E7E0D3] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void removeSection(sec.id)}
                  className="p-1.5 bg-white border border-[#E7E0D3] text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {editingSection && (
          <div className="mt-6 p-5 border border-[#C89D46] bg-[#F8F5EE] space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-xl font-semibold text-[#0D2B22]">
                Edit Block: {editingSection.title}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setSections((prev) => prev.map((s) => (s.id === editingSection.id ? editingSection : s)));
                  setEditingSection(null);
                }}
                className="px-4 py-1.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
              >
                Apply to Draft
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Block Type</label>
                <select
                  value={editingSection.type}
                  onChange={(e) => setEditingSection({ ...editingSection, type: e.target.value as HomepageSectionType })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                >
                  <option value="propertyGrid">Property Grid</option>
                  <option value="propertyCarousel">Property Carousel</option>
                  <option value="imageAndText">Image & Text</option>
                  <option value="statistics">Statistics & Process</option>
                  <option value="testimonials">Testimonials</option>
                  <option value="agentProfiles">Agent Profiles</option>
                  <option value="locationGrid">Location Grid</option>
                  <option value="callToAction">Call To Action</option>
                  <option value="newsletter">Newsletter</option>
                  <option value="customContent">Custom Content</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Background Tone</label>
                <select
                  value={editingSection.backgroundTone}
                  onChange={(e) => setEditingSection({ ...editingSection, backgroundTone: e.target.value as BackgroundTone })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                >
                  <option value="ivory">Warm Ivory</option>
                  <option value="white">Pure White</option>
                  <option value="navy">Deep Forest Green (#0D2B22)</option>
                  <option value="charcoal">Charcoal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Eyebrow</label>
                <input
                  type="text"
                  value={editingSection.eyebrow || ''}
                  onChange={(e) => setEditingSection({ ...editingSection, eyebrow: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#646873] mb-1">Heading</label>
                <input
                  type="text"
                  value={editingSection.title}
                  onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Max Items</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={editingSection.maxItems || 4}
                  onChange={(e) => setEditingSection({ ...editingSection, maxItems: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#646873] mb-1">Subtitle / Copy</label>
                <textarea
                  rows={2}
                  value={editingSection.subtitle || ''}
                  onChange={(e) => setEditingSection({ ...editingSection, subtitle: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PagesSeoCmsPanel() {
  const { firebaseUser, userProfile } = useAuth();
  const { pages, allPages, refreshCatalog, refreshUserData, showToast, navigate } = usePlatform();

  const list = allPages.length > 0 ? allPages : pages;
  const [editing, setEditing] = useState<Omit<CmsPage, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);

  if (!firebaseUser) return null;
  const actorName = userProfile?.displayName || firebaseUser.email || 'Admin';

  const startNewPage = () => {
    setIsNew(true);
    setEditing({
      id: generateId('page'),
      title: 'New Editorial Page',
      slug: `editorial-${Date.now().toString().slice(-4)}`,
      description: 'Page summary for readers and search engines.',
      heroImageUrl: '',
      sections: [{ id: generateId('sec'), heading: 'Section Heading', body: 'Write rich architectural copy here.', layout: 'text-only' }],
      status: 'draft',
      visibility: 'public',
      seoTitle: 'New Page | ESTATELY',
      seoDescription: '',
      ogImageUrl: '',
      noIndex: false,
    });
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await saveCmsPage(editing, isNew, firebaseUser.uid, actorName);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('CMS Page saved.', 'success');
      setEditing(null);
    } catch {
      showToast('Failed to save CMS page.', 'error');
    }
  };

  const handleDeletePage = async (id: string) => {
    try {
      await deleteCmsPage(id);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Page deleted.', 'info');
    } catch {
      showToast('Could not delete page.', 'error');
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSavePage} className="bg-white border border-[#E7E0D3] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E0D3] pb-4">
          <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">
            {isNew ? 'Create CMS Page' : `Edit Page: ${editing.title}`}
          </h2>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-[#E7E0D3] text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer">
              Save Page
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Page Title</label>
            <input
              type="text"
              required
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">URL Slug</label>
            <input
              type="text"
              required
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: sanitizeSlug(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as 'draft' | 'published' })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Visibility</label>
              <select
                value={editing.visibility}
                onChange={(e) => setEditing({ ...editing, visibility: e.target.value as 'public' | 'private' })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Page Description</label>
          <textarea
            rows={2}
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
          />
        </div>

        <div className="space-y-4 pt-4 border-t border-[#E7E0D3]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#0D2B22]">Page Content Sections</h3>
            <button
              type="button"
              onClick={() =>
                setEditing({
                  ...editing,
                  sections: [
                    ...editing.sections,
                    { id: generateId('psec'), heading: 'New Section', body: '', layout: 'text-only' },
                  ],
                })
              }
              className="px-3 py-1.5 bg-[#C89D46] text-[#0D2B22] text-xs font-semibold cursor-pointer"
            >
              Add Content Block
            </button>
          </div>
          {editing.sections.map((sec: CmsPageSection, idx: number) => (
            <div key={sec.id} className="p-4 border border-[#E7E0D3] bg-[#F8F5EE] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#646873]">Section {idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({ ...editing, sections: editing.sections.filter((s) => s.id !== sec.id) })
                  }
                  className="text-xs text-red-700 cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sections: editing.sections.map((s) => (s.id === sec.id ? { ...s, heading: e.target.value } : s)),
                    })
                  }
                  placeholder="Section Heading"
                  className="px-3 py-2 bg-white border border-[#E7E0D3] text-sm"
                />
                <select
                  value={sec.layout || 'text-only'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sections: editing.sections.map((s) =>
                        s.id === sec.id ? { ...s, layout: e.target.value as CmsPageSection['layout'] } : s
                      ),
                    })
                  }
                  className="px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
                >
                  <option value="text-only">Text Only</option>
                  <option value="image-right">Image Right</option>
                  <option value="image-left">Image Left</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={sec.body}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    sections: editing.sections.map((s) => (s.id === sec.id ? { ...s, body: e.target.value } : s)),
                  })
                }
                placeholder="Section body copy..."
                className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-sm"
              />
              <input
                type="text"
                value={sec.imageUrl || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    sections: editing.sections.map((s) => (s.id === sec.id ? { ...s, imageUrl: e.target.value } : s)),
                  })
                }
                placeholder="Optional Section Image URL"
                className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs font-mono-data"
              />
            </div>
          ))}
        </div>

        <div className="space-y-4 pt-4 border-t border-[#E7E0D3]">
          <h3 className="font-display text-lg font-semibold text-[#0D2B22]">SEO & Indexing Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">SEO Meta Title</label>
              <input
                type="text"
                value={editing.seoTitle}
                onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Social Sharing Image (OG URL)</label>
              <input
                type="text"
                value={editing.ogImageUrl || ''}
                onChange={(e) => setEditing({ ...editing, ogImageUrl: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#646873] mb-1">Meta Description</label>
              <textarea
                rows={2}
                value={editing.seoDescription}
                onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={editing.noIndex}
                onChange={(e) => setEditing({ ...editing, noIndex: e.target.checked })}
              />
              Exclude from search engine indexing (noindex)
            </label>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E0D3] p-5 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">CMS Pages & SEO</h2>
          <p className="text-xs text-[#646873]">Create, publish, and configure SEO slugs for website pages.</p>
        </div>
        <button
          type="button"
          onClick={startNewPage}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C89D46]" />
          <span>New Page</span>
        </button>
      </div>

      <div className="bg-white border border-[#E7E0D3] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E7E0D3] bg-[#F8F5EE] text-[11px] uppercase tracking-wider text-[#646873]">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E0D3]">
            {list.map((pg) => (
              <tr key={pg.id} className="hover:bg-[#F8F5EE]/50">
                <td className="py-3 px-4 font-semibold text-[#0D2B22]">{pg.title}</td>
                <td className="py-3 px-4 font-mono-data text-[#646873]">/{pg.slug}</td>
                <td className="py-3 px-4 capitalize">{pg.status}</td>
                <td className="py-3 px-4 capitalize">{pg.visibility}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => navigate({ type: 'page', slug: pg.slug })}
                    className="px-2.5 py-1 border border-[#E7E0D3] cursor-pointer"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNew(false);
                      setEditing(pg);
                    }}
                    className="px-2.5 py-1 border border-[#E7E0D3] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePage(pg.id)}
                    className="px-2.5 py-1 border border-[#E7E0D3] text-red-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NavigationCmsPanel() {
  const { navItems, allNavItems, refreshCatalog, refreshUserData, showToast } = usePlatform();
  const items = allNavItems.length > 0 ? allNavItems : navItems;
  const [label, setLabel] = useState('');
  const [href, setHref] = useState('/page/about');
  const [location, setLocation] = useState<'header' | 'footer'>('header');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    try {
      await saveNavMenuItem({
        id: generateId('nav'),
        label: label.trim(),
        href: href.trim(),
        location,
        order: items.length + 1,
        visible: true,
      });
      setLabel('');
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Navigation link added.', 'success');
    } catch {
      showToast('Failed to add navigation link.', 'error');
    }
  };

  const toggleVisibility = async (item: NavigationMenuItem) => {
    try {
      await saveNavMenuItem({ ...item, visible: !item.visible });
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Menu updated.', 'success');
    } catch {
      showToast('Failed to update menu item.', 'error');
    }
  };

  const moveOrder = async (item: NavigationMenuItem, delta: number) => {
    try {
      await saveNavMenuItem({ ...item, order: Math.max(1, item.order + delta) });
      await Promise.all([refreshCatalog(), refreshUserData()]);
    } catch {
      showToast('Failed to reorder menu item.', 'error');
    }
  };

  const removeNav = async (id: string) => {
    try {
      await deleteNavMenuItem(id);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Menu item deleted.', 'info');
    } catch {
      showToast('Failed to delete menu item.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E7E0D3] p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Menu Label</label>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Architecture"
            className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Target Link (#buy or /page/slug)</label>
          <input
            type="text"
            required
            value={href}
            onChange={(e) => setHref(e.target.value)}
            className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Menu Location</label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value as 'header' | 'footer')}
            className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
          >
            <option value="header">Header Navigation</option>
            <option value="footer">Footer Links</option>
          </select>
        </div>
        <button type="submit" className="py-2.5 px-4 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer">
          Add Menu Item
        </button>
      </form>

      <div className="bg-white border border-[#E7E0D3] divide-y divide-[#E7E0D3]">
        {items.map((item) => (
          <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <span className="font-semibold text-[#0D2B22] text-sm">{item.label}</span>
              <span className="mx-2 text-[#646873]">·</span>
              <span className="font-mono-data text-[#646873]">{item.href}</span>
              <span className="mx-2 text-[#646873]">·</span>
              <span className="uppercase text-[#C89D46] font-semibold">{item.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => void moveOrder(item, -1)} className="px-2 py-1 border border-[#E7E0D3] cursor-pointer">Order -</button>
              <button type="button" onClick={() => void moveOrder(item, 1)} className="px-2 py-1 border border-[#E7E0D3] cursor-pointer">Order +</button>
              <button type="button" onClick={() => void toggleVisibility(item)} className="px-3 py-1 border border-[#E7E0D3] cursor-pointer">
                {item.visible ? 'Visible' : 'Hidden'}
              </button>
              <button type="button" onClick={() => void removeNav(item.id)} className="px-2.5 py-1 border border-[#E7E0D3] text-red-700 cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BrandingSettingsPanel() {
  const { firebaseUser, userProfile } = useAuth();
  const { siteSettings, refreshCatalog, showToast } = usePlatform();
  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(siteSettings);
  }, [siteSettings]);

  if (!firebaseUser) return null;
  const actorName = userProfile?.displayName || firebaseUser.email || 'Admin';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(form, firebaseUser.uid, actorName);
      await refreshCatalog();
      showToast('Site branding and contact settings saved.', 'success');
    } catch {
      showToast('Failed to save site settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white border border-[#E7E0D3] p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-[#E7E0D3] pb-4">
        <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">Website Branding & Contact</h2>
        <button type="submit" disabled={saving} className="px-5 py-2.5 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer">
          {saving ? 'Saving...' : 'Save Branding'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Brand Name</label>
          <input type="text" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Brand Tagline</label>
          <input type="text" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Logo URL (Optional)</label>
          <input type="text" value={form.logoUrl || ''} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Favicon URL (Optional)</label>
          <input type="text" value={form.faviconUrl || ''} onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Primary Color</label>
          <input type="color" value={form.primaryColor || '#0D2B22'} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} className="w-20 h-10 border border-[#E7E0D3]" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Accent Color</label>
          <input type="color" value={form.accentColor || '#C89D46'} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} className="w-20 h-10 border border-[#E7E0D3]" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Contact Email</label>
          <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Contact Phone</label>
          <input type="text" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#646873] mb-1">Office Address</label>
          <input type="text" value={form.officeAddress || ''} onChange={(e) => setForm({ ...form, officeAddress: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#646873] mb-1">Footer Description</label>
          <textarea rows={2} value={form.footerDescription || ''} onChange={(e) => setForm({ ...form, footerDescription: e.target.value })} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
      </div>

      <div className="pt-6 border-t border-[#E7E0D3] space-y-4">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#0D2B22]">
            Ethiopian Birr (ETB) Demo Conversion Controls
          </h3>
          <p className="text-xs text-[#646873] mt-0.5">
            Listings default to ETB. USD and EUR figures use illustrative demo reference rates for showcase purposes only (not live market FX).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#F8F5EE] border border-[#E7E0D3]">
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Conversion Source Mode</label>
            <select
              value={form.exchangeRates?.mode || 'manual'}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangeRates: {
                    etbPerUsd: form.exchangeRates?.etbPerUsd || 128.5,
                    etbPerEur: form.exchangeRates?.etbPerEur || 138.8,
                    sourceLabel: form.exchangeRates?.sourceLabel || 'Illustrative Demo Rate (Not Live or Verified)',
                    updatedDate: form.exchangeRates?.updatedDate || '',
                    mode: e.target.value as 'live' | 'manual',
                  },
                })
              }
              className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-sm"
            >
              <option value="live">Default Demo Reference Rate</option>
              <option value="manual">Custom Demo Reference Rate</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">1 USD in ETB (Demo)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={form.exchangeRates?.etbPerUsd ?? 128.5}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangeRates: {
                    etbPerUsd: Number(e.target.value) || 128.5,
                    etbPerEur: form.exchangeRates?.etbPerEur || 138.8,
                    mode: form.exchangeRates?.mode || 'manual',
                    sourceLabel: form.exchangeRates?.sourceLabel,
                    updatedDate: form.exchangeRates?.updatedDate,
                  },
                })
              }
              className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">1 EUR in ETB (Demo)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={form.exchangeRates?.etbPerEur ?? 138.8}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangeRates: {
                    etbPerUsd: form.exchangeRates?.etbPerUsd || 128.5,
                    etbPerEur: Number(e.target.value) || 138.8,
                    mode: form.exchangeRates?.mode || 'manual',
                    sourceLabel: form.exchangeRates?.sourceLabel,
                    updatedDate: form.exchangeRates?.updatedDate,
                  },
                })
              }
              className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#646873] mb-1">Demo Rate Label</label>
            <input
              type="text"
              value={form.exchangeRates?.sourceLabel || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangeRates: {
                    etbPerUsd: form.exchangeRates?.etbPerUsd || 128.5,
                    etbPerEur: form.exchangeRates?.etbPerEur || 138.8,
                    mode: form.exchangeRates?.mode || 'manual',
                    sourceLabel: e.target.value,
                    updatedDate: form.exchangeRates?.updatedDate,
                  },
                })
              }
              placeholder="Illustrative Demo Rate (Not Live or Verified)"
              className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Rate Label Date</label>
            <input
              type="text"
              value={form.exchangeRates?.updatedDate || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  exchangeRates: {
                    etbPerUsd: form.exchangeRates?.etbPerUsd || 128.5,
                    etbPerEur: form.exchangeRates?.etbPerEur || 138.8,
                    mode: form.exchangeRates?.mode || 'manual',
                    sourceLabel: form.exchangeRates?.sourceLabel,
                    updatedDate: e.target.value,
                  },
                })
              }
              placeholder="Demo Reference"
              className="w-full px-3 py-2 bg-white border border-[#E7E0D3] text-xs"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

export function MediaLibraryPanel() {
  const { firebaseUser } = useAuth();
  const { showToast } = usePlatform();
  const [assets, setAssets] = useState<MediaAsset[]>(SAMPLE_MEDIA_ASSETS);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [altText, setAltText] = useState('');
  const [collectionName, setCollectionName] = useState('Exteriors');

  useEffect(() => {
    fetchMediaLibrary()
      .then((res) => {
        if (res.length > 0) setAssets(res);
      })
      .catch(() => {});
  }, []);

  if (!firebaseUser) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    try {
      await saveMediaAsset({
        id: generateId('media'),
        title: title.trim(),
        url: url.trim(),
        altText: altText.trim() || title.trim(),
        collection: collectionName,
        uploadedBy: firebaseUser.uid,
      });
      const refreshed = await fetchMediaLibrary();
      setAssets(refreshed.length > 0 ? refreshed : SAMPLE_MEDIA_ASSETS);
      setTitle('');
      setUrl('');
      setAltText('');
      showToast('Media asset saved to library.', 'success');
    } catch {
      showToast('Failed to save media asset.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E7E0D3] p-6 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Asset Title</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#646873] mb-1">Image URL</label>
          <input type="text" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/src/assets/images/..." className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Alt Text</label>
          <input type="text" value={altText} onChange={(e) => setAltText(e.target.value)} className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm" />
        </div>
        <div className="flex gap-2">
          <select value={collectionName} onChange={(e) => setCollectionName(e.target.value)} className="px-2 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs">
            <option value="Exteriors">Exteriors</option>
            <option value="Interiors">Interiors</option>
            <option value="Commercial">Commercial</option>
            <option value="Destinations">Destinations</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-[#0D2B22] text-white text-xs font-semibold cursor-pointer">
            Add
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map((asset) => (
          <div key={asset.id} className="bg-white border border-[#E7E0D3] overflow-hidden flex flex-col">
            <div className="h-44 bg-[#0D2B22]">
              <SafeImage src={asset.url} alt={asset.altText} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#C89D46] font-semibold">{asset.collection}</p>
                <h3 className="font-display text-lg font-semibold text-[#0D2B22]">{asset.title}</h3>
                <p className="text-xs text-[#646873] mt-1 truncate">{asset.altText}</p>
              </div>
              <div className="pt-3 mt-3 border-t border-[#E7E0D3] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(asset.url);
                    showToast('Asset URL copied.', 'success');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D2B22] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteMediaAsset(asset.id);
                      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
                      showToast('Asset removed.', 'info');
                    } catch {
                      showToast('Failed to delete asset.', 'error');
                    }
                  }}
                  className="text-xs text-red-700 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

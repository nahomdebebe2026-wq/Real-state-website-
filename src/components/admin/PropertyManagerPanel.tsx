import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlatform } from '../../context/PlatformContext';
import {
  CurrencyCode,
  FurnishedStatus,
  ListingType,
  ModelPreset,
  Property,
  PropertyStatus,
} from '../../types';
import { deleteProperty, saveProperty } from '../../services/firestoreService';
import { formatPrice, generateId } from '../../utils/formatters';
import { SafeImage } from '../common/SafeImage';
import { GENERATED_IMAGES } from '../../data/seedData';

function createEmptyProperty(agentUid: string, agentId: string): Omit<Property, 'createdAt' | 'updatedAt'> {
  return {
    id: generateId('prop'),
    reference: `ETH-DEMO-${Date.now().toString().slice(-4)}`,
    title: '',
    description: '',
    price: 45000000,
    currency: 'ETB',
    listingType: 'buy',
    propertyType: 'Villa',
    category: 'Luxury Villas',
    city: 'Addis Ababa',
    neighborhood: 'Demo Location 01',
    address: 'Demo Address — Not a Real Location',
    lat: 0,
    lng: 0,
    bedrooms: 4,
    bathrooms: 4,
    areaSqm: 380,
    parking: 3,
    furnished: 'unfurnished',
    amenities: ['Solar Backup', 'Courtyard Garden', 'Demo Security Gate'],
    features: ['Travertine stone terrace', 'Private water reservoir'],
    nearbyFacilities: ['Illustrative Transit Link (Demo)', 'Sample Civic Plaza (Demo)'],
    mainImageUrl: GENERATED_IMAGES.heroVilla,
    galleryUrls: [GENERATED_IMAGES.heroVilla],
    videoUrl: '',
    virtualTourUrl: '',
    floorPlanUrl: 'interactive-blueprint',
    imageCaptions: [],
    agentId,
    agentUid,
    status: 'draft',
    featured: false,
    verified: false,
    isSample: true,
    viewsCount: 0,
    modelPreset: 'villa',
  };
}

export function PropertyManagerPanel() {
  const { firebaseUser, userProfile, isAdmin } = useAuth();
  const {
    allManageableProperties,
    properties,
    agents,
    categories,
    showToast,
    refreshCatalog,
    refreshUserData,
    displayCurrency,
    exchangeRates,
  } = usePlatform();

  const sourceList = allManageableProperties.length > 0 ? allManageableProperties : isAdmin ? properties : [];

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PropertyStatus>('all');
  const [editing, setEditing] = useState<Omit<Property, 'createdAt' | 'updatedAt'> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [amenitiesText, setAmenitiesText] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [nearbyText, setNearbyText] = useState('');
  const [galleryText, setGalleryText] = useState('');

  if (!firebaseUser) return null;

  const actorName = userProfile?.displayName || firebaseUser.email || 'Admin';

  const openEditor = (prop: Omit<Property, 'createdAt' | 'updatedAt'>, creating: boolean) => {
    setEditing({ ...prop });
    setAmenitiesText((prop.amenities || []).join(', '));
    setFeaturesText((prop.features || []).join('\n'));
    setNearbyText((prop.nearbyFacilities || []).join(', '));
    setGalleryText((prop.galleryUrls || []).join('\n'));
    setIsNew(creating);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.title.trim().length < 3 || editing.description.trim().length < 10) {
      showToast('Please provide a title (3+ chars) and description (10+ chars).', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload: Omit<Property, 'createdAt' | 'updatedAt'> = {
        ...editing,
        amenities: amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        features: featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        nearbyFacilities: nearbyText.split(',').map((s) => s.trim()).filter(Boolean),
        galleryUrls: galleryText.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      await saveProperty(payload, isNew, firebaseUser.uid, actorName);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast(isNew ? 'Property created in Firestore.' : 'Property updated.', 'success');
      setEditing(null);
    } catch (error) {
      console.error(error);
      showToast('Failed to save property. Check permissions and fields.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const quickUpdate = async (prop: Property, patch: Partial<Property>, notice: string) => {
    try {
      await saveProperty({ ...prop, ...patch }, false, firebaseUser.uid, actorName);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast(notice, 'success');
    } catch {
      showToast('Could not update property status.', 'error');
    }
  };

  const handleDuplicate = async (prop: Property) => {
    const dup: Omit<Property, 'createdAt' | 'updatedAt'> = {
      ...prop,
      id: generateId('prop'),
      reference: `${prop.reference}-COPY`,
      title: `${prop.title} (Copy)`,
      status: 'draft',
      featured: false,
      agentUid: isAdmin ? prop.agentUid : firebaseUser.uid,
    };
    try {
      await saveProperty(dup, true, firebaseUser.uid, actorName);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Listing duplicated as draft.', 'success');
    } catch {
      showToast('Could not duplicate listing.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProperty(id, firebaseUser.uid, actorName);
      setConfirmDeleteId(null);
      await Promise.all([refreshCatalog(), refreshUserData()]);
      showToast('Property deleted.', 'info');
    } catch {
      showToast('Failed to delete property.', 'error');
    }
  };

  const filtered = sourceList.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${p.title} ${p.city} ${p.reference}`.toLowerCase().includes(q);
    }
    return true;
  });

  if (editing) {
    return (
      <form onSubmit={handleSave} className="bg-white border border-[#E7E0D3] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E7E0D3]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0D2B22]">
              {isNew ? 'Add Ethiopian Sample Listing' : `Edit: ${editing.title}`}
            </h2>
            <p className="text-xs text-[#646873]">Reference {editing.reference}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 border border-[#E7E0D3] rounded-full text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#0D2B22] text-[#F8F5EE] rounded-full text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Property'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#646873] mb-1">Property Title *</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Reference Code *</label>
            <input
              type="text"
              required
              value={editing.reference}
              onChange={(e) => setEditing({ ...editing, reference: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Price *</label>
            <input
              type="number"
              min={0}
              max={5000000000}
              required
              value={editing.price}
              onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Base Currency</label>
            <select
              value={editing.currency}
              onChange={(e) => setEditing({ ...editing, currency: e.target.value as CurrencyCode })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              <option value="ETB">ETB (Ethiopian Birr)</option>
              <option value="USD">USD (US Dollar)</option>
              <option value="EUR">EUR (Euro)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Transaction Type</label>
            <select
              value={editing.listingType}
              onChange={(e) => setEditing({ ...editing, listingType: e.target.value as ListingType })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              <option value="buy">Buy (Sale)</option>
              <option value="rent">Rent (Lease)</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Property Type</label>
            <input
              type="text"
              required
              value={editing.propertyType}
              onChange={(e) => setEditing({ ...editing, propertyType: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Category</label>
            <select
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">3D Massing Preset</label>
            <select
              value={editing.modelPreset}
              onChange={(e) => setEditing({ ...editing, modelPreset: e.target.value as ModelPreset })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              <option value="villa">Cantilever Villa</option>
              <option value="penthouse">Sky Penthouse</option>
              <option value="estate">Colonnade Estate</option>
              <option value="commercial">Commercial Atrium</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">City *</label>
            <input
              type="text"
              required
              value={editing.city}
              onChange={(e) => setEditing({ ...editing, city: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Neighborhood</label>
            <input
              type="text"
              value={editing.neighborhood}
              onChange={(e) => setEditing({ ...editing, neighborhood: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Street Address</label>
            <input
              type="text"
              value={editing.address}
              onChange={(e) => setEditing({ ...editing, address: e.target.value })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Bedrooms</label>
            <input
              type="number"
              min={0}
              max={50}
              value={editing.bedrooms}
              onChange={(e) => setEditing({ ...editing, bedrooms: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Bathrooms</label>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={editing.bathrooms}
              onChange={(e) => setEditing({ ...editing, bathrooms: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Area (m²)</label>
            <input
              type="number"
              min={1}
              value={editing.areaSqm}
              onChange={(e) => setEditing({ ...editing, areaSqm: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Parking Spaces</label>
            <input
              type="number"
              min={0}
              value={editing.parking}
              onChange={(e) => setEditing({ ...editing, parking: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Furnished Status</label>
            <select
              value={editing.furnished}
              onChange={(e) => setEditing({ ...editing, furnished: e.target.value as FurnishedStatus })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              <option value="furnished">Furnished</option>
              <option value="semi-furnished">Semi-Furnished</option>
              <option value="unfurnished">Unfurnished</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Listing Status</label>
            <select
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as PropertyStatus })}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="sold">Sold</option>
              <option value="rented">Rented</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#646873] mb-1">Full Description *</label>
          <textarea
            rows={4}
            required
            minLength={10}
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-[#E7E0D3]">
          <div className="md:col-span-8 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Main Image URL</label>
              <input
                type="text"
                value={editing.mainImageUrl}
                onChange={(e) => setEditing({ ...editing, mainImageUrl: e.target.value })}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm font-mono-data"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Gallery Image URLs (one per line)</label>
              <textarea
                rows={3}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Virtual Tour URL (Optional)</label>
                <input
                  type="text"
                  value={editing.virtualTourUrl || ''}
                  onChange={(e) => setEditing({ ...editing, virtualTourUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#646873] mb-1">Floor Plan URL (or interactive-blueprint)</label>
                <input
                  type="text"
                  value={editing.floorPlanUrl || ''}
                  onChange={(e) => setEditing({ ...editing, floorPlanUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs font-mono-data"
                />
              </div>
            </div>
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-[#646873] mb-1">Main Image Preview</label>
            <div className="h-44 border border-[#E7E0D3] rounded-xl overflow-hidden bg-[#0D2B22]">
              <SafeImage src={editing.mainImageUrl} alt="Listing preview" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Amenities (comma-separated)</label>
            <input
              type="text"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Illustrative Demo Context (comma-separated)</label>
            <input
              type="text"
              value={nearbyText}
              onChange={(e) => setNearbyText(e.target.value)}
              placeholder="e.g. Illustrative Transit Link (Demo), Sample Civic Plaza (Demo)"
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#646873] mb-1">Key Features (one per line)</label>
            <textarea
              rows={2}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-sm"
            />
          </div>
        </div>

        {isAdmin && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E7E0D3]">
            <div>
              <label className="block text-xs font-semibold text-[#646873] mb-1">Assigned Demo Advisor</label>
              <select
                value={editing.agentId}
                onChange={(e) => {
                  const chosen = agents.find((a) => a.id === e.target.value);
                  setEditing({
                    ...editing,
                    agentId: e.target.value,
                    agentUid: chosen?.uid || editing.agentUid,
                  });
                }}
                className="w-full px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-[#0D2B22] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              Featured on Homepage
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-[#0D2B22] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isSample}
                onChange={(e) => setEditing({ ...editing, isSample: e.target.checked })}
              />
              Fictional Demo Sample Flag
            </label>
          </div>
        )}
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E7E0D3] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#646873] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, city, reference..."
              className="w-full pl-9 pr-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PropertyStatus)}
            className="px-3 py-2 bg-[#F8F5EE] border border-[#E7E0D3] text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="sold">Sold</option>
            <option value="rented">Rented</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openEditor(createEmptyProperty(firebaseUser.uid, agents[0]?.id || 'agent_selamawit_tadesse'), true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D2B22] text-[#F8F5EE] rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-[#C89D46]" />
          <span>Add Property</span>
        </button>
      </div>

      <div className="bg-white border border-[#E7E0D3] rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E7E0D3] bg-[#F8F5EE] text-[11px] uppercase tracking-wider text-[#646873]">
              <th className="py-3 px-4">Property</th>
              <th className="py-3 px-4">Ref</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Price ({displayCurrency})</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7E0D3] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#646873]">
                  No properties found in this view. Click "Add Property" to create a listing.
                </td>
              </tr>
            ) : (
              filtered.map((prop) => (
                <tr key={prop.id} className="hover:bg-[#F8F5EE]/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-9 shrink-0 rounded-lg overflow-hidden bg-[#0D2B22]">
                        <SafeImage src={prop.mainImageUrl} alt={prop.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0D2B22] truncate max-w-[240px]">{prop.title}</p>
                        <p className="text-[11px] text-[#646873]">{prop.neighborhood ? `${prop.neighborhood}, ` : ''}{prop.city}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-data text-[#4A4F5A]">{prop.reference}</td>
                  <td className="py-3 px-4 capitalize">{prop.listingType} · {prop.propertyType}</td>
                  <td className="py-3 px-4 text-right font-mono-data font-semibold text-[#0D2B22]">
                    {formatPrice(prop.price, prop.currency, displayCurrency, prop.listingType, exchangeRates)}
                  </td>
                  <td className="py-3 px-4 capitalize font-medium">
                    {prop.status} {prop.featured ? '· Featured' : ''}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        title={prop.status === 'published' ? 'Unpublish to Draft' : 'Publish'}
                        onClick={() =>
                          void quickUpdate(
                            prop,
                            { status: prop.status === 'published' ? 'draft' : 'published' },
                            prop.status === 'published' ? 'Moved to draft.' : 'Property published.'
                          )
                        }
                        className="p-1.5 border border-[#E7E0D3] hover:border-[#0D2B22] cursor-pointer"
                      >
                        {prop.status === 'published' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          title="Toggle Featured"
                          onClick={() => void quickUpdate(prop, { featured: !prop.featured }, 'Updated featured status.')}
                          className={`p-1.5 border border-[#E7E0D3] cursor-pointer ${prop.featured ? 'text-[#C89D46]' : 'text-[#646873]'}`}
                        >
                          <Star className="w-3.5 h-3.5" fill={prop.featured ? '#C89D46' : 'none'} />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Mark Sold / Rented"
                        onClick={() =>
                          void quickUpdate(
                            prop,
                            { status: prop.listingType === 'rent' ? 'rented' : 'sold' },
                            `Marked as ${prop.listingType === 'rent' ? 'rented' : 'sold'}.`
                          )
                        }
                        className="p-1.5 border border-[#E7E0D3] hover:border-[#0D2B22] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() => void handleDuplicate(prop)}
                        className="p-1.5 border border-[#E7E0D3] hover:border-[#0D2B22] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => openEditor(prop, false)}
                        className="p-1.5 border border-[#E7E0D3] hover:border-[#0D2B22] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => setConfirmDeleteId(prop.id)}
                        className="p-1.5 border border-[#E7E0D3] text-[#B65B3A] hover:border-[#B65B3A] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-[#081C15]/70 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E7E0D3] rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h3 className="font-display text-2xl font-semibold text-[#0D2B22] mb-2">Delete Listing?</h3>
            <p className="text-xs text-[#4A4F5A] mb-6">
              This action permanently deletes the property document from Firestore.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 border border-[#E7E0D3] rounded-full text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(confirmDeleteId)}
                className="px-4 py-2 bg-[#B65B3A] text-white rounded-full text-xs font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

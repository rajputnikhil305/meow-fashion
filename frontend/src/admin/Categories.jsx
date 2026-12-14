import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Sparkles, Power } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';

const PRESET_CATEGORIES = [
  {
    name: 'Dresses',
    description: 'Summer midis, wrap dresses, and vintage silhouettes',
    imageUrl: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80',
    displayOrder: 1,
  },
  {
    name: 'Tops & T-shirts',
    description: 'Crop tops, satin blouses, and everyday oversized shirts',
    imageUrl: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=700&q=80',
    displayOrder: 2,
  },
  {
    name: 'Kurtis & Ethnic Wear',
    description: 'Printed cotton kurtis and timeless festive ethnic finds',
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80',
    displayOrder: 3,
  },
  {
    name: 'Jeans & Trousers',
    description: 'High-waist trousers, straight-fit denim, and tailored pants',
    imageUrl: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=80',
    displayOrder: 4,
  },
  {
    name: 'Skirts',
    description: 'Pleated midis, flared summer skirts, and minimalist cuts',
    imageUrl: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=700&q=80',
    displayOrder: 5,
  },
  {
    name: 'Co-ord Sets',
    description: 'Effortless matching two-piece ensembles',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=80',
    displayOrder: 6,
  },
  {
    name: 'Jackets & Outerwear',
    description: 'Vintage denim jackets, cardigans, and cozy layers',
    imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=700&q=80',
    displayOrder: 7,
  },
  {
    name: 'Party Wear',
    description: 'Statement evening dresses and cocktail looks',
    imageUrl: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=700&q=80',
    displayOrder: 8,
  },
  {
    name: 'Sarees & Dupattas',
    description: 'Handpicked handloom drapes, chiffon sarees, and embroidered dupattas',
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80',
    displayOrder: 9,
  },
  {
    name: 'Sweaters & Cardigans',
    description: 'Soft knitwear, vintage pullovers, and winter layering pieces',
    imageUrl: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=700&q=80',
    displayOrder: 10,
  },
  {
    name: 'Footwear & Bags',
    description: 'Curated handbags, totes, heels, and boutique footwear',
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80',
    displayOrder: 11,
  },
  {
    name: 'Accessories',
    description: 'Scarves, belts, sunglasses, and curated boutique accents',
    imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=700&q=80',
    displayOrder: 12,
  },
];

export default function Categories() {
  const { refreshSettings } = useStoreSettings();
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reassignTo, setReassignTo] = useState('');

  const load = () => {
    api.get('/admin/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setDisplayOrder(0);
    setIsActive(true);
    setImageUrl('');
    setFile(null);
  };

  const applyPreset = (preset) => {
    setEditingId(null);
    setName(preset.name);
    setDescription(preset.description);
    setDisplayOrder(preset.displayOrder);
    setIsActive(true);
    setImageUrl(preset.imageUrl);
    setFile(null);
    toast.success(`Loaded preset "${preset.name}" into form`);
  };

  const handleSeedPresets = async () => {
    setSeeding(true);
    try {
      const { data } = await api.post('/admin/categories/seed-demo');
      toast.success(data.message || 'Preset categories loaded');
      load();
      refreshSettings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('description', description);
    formData.append('displayOrder', String(displayOrder));
    formData.append('isActive', String(isActive));
    if (file) formData.append('image', file);
    else if (imageUrl.trim()) formData.append('imageUrl', imageUrl.trim());

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/categories/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Category updated and synced to storefront');
      } else {
        await api.post('/admin/categories', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Category added and live on storefront');
      }
      resetForm();
      load();
      refreshSettings();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat._id);
    setName(cat.name);
    setDescription(cat.description || '');
    setDisplayOrder(cat.displayOrder || 0);
    setIsActive(Boolean(cat.isActive));
    setImageUrl(cat.image?.url || '');
    setFile(null);
  };

  const toggleActive = async (cat) => {
    try {
      await api.put(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success(cat.isActive ? 'Category hidden from storefront' : 'Category activated on storefront');
      load();
      refreshSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (cat) => {
    if ((cat.productCount || 0) > 0) {
      const otherCats = categories.filter((c) => c._id !== cat._id);
      if (otherCats.length === 0) {
        toast.error('Create another category first to reassign existing products before deleting.');
        return;
      }
      setDeleteTarget(cat);
      setReassignTo(otherCats[0]._id);
      return;
    }

    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${cat._id}`);
      toast.success('Category deleted');
      load();
      refreshSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmReassignDelete = async () => {
    if (!deleteTarget || !reassignTo) return;
    try {
      await api.delete(`/admin/categories/${deleteTarget._id}?reassignTo=${reassignTo}`);
      toast.success(`Products moved and "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      setReassignTo('');
      load();
      refreshSettings();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const existingNames = new Set(categories.map((c) => c.name.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="card-boutique p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-charcoal">
              Pre-Defined Category Options & Custom Builder
            </h2>
            <p className="text-xs text-charcoal/65">
              Click any preset below to load it into the form, load all default demo categories at once, or type your own custom category. Changes sync directly to the customer "Shop by Category" grid and navigation.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedPresets}
            className="btn-sage text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {seeding ? 'Loading...' : 'Load Default Demo Categories'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {PRESET_CATEGORIES.map((preset) => {
            const exists = existingNames.has(preset.name.toLowerCase());
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  exists
                    ? 'border-sage/40 bg-sage/10 text-sage-dark hover:bg-sage/20'
                    : 'border-charcoal/15 bg-cream text-charcoal hover:border-charcoal'
                }`}
              >
                + {preset.name} {exists ? '(Active)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {deleteTarget && (
        <div className="rounded-xl border border-dusty-pink bg-dusty-pink/10 p-5">
          <h3 className="font-serif text-base font-bold text-charcoal">
            Reassign Products Before Deleting "{deleteTarget.name}"
          </h3>
          <p className="mt-1 text-xs text-charcoal/75">
            This category currently has {deleteTarget.productCount} product(s). Select another category to move those products into before deleting:
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              className="input-boutique max-w-xs py-2 text-xs"
            >
              {categories
                .filter((c) => c._id !== deleteTarget._id)
                .map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <button type="button" onClick={confirmReassignDelete} className="btn-primary text-xs">
              Move Products & Delete Category
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(null);
                setReassignTo('');
              }}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="card-boutique p-6">
            <h2 className="mb-4 font-serif text-xl font-bold text-charcoal">
              {editingId ? 'Edit Category' : 'Add Custom or Preset Category'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dresses or write custom category"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-boutique"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Display Order</label>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="input-boutique"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="accent-sage-dark"
                    />
                    Active on Storefront
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Category Image</label>
                <label className="btn-secondary mb-2 w-full cursor-pointer text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {file ? file.name : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="input-boutique"
                />
              </div>

              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Update Category' : 'Save Category'}
                </button>
                {editingId && (
                  <button type="button" onClick={resetForm} className="btn-secondary">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-boutique overflow-hidden">
            <div className="border-b border-charcoal/10 px-6 py-4">
              <h2 className="font-serif text-xl font-bold text-charcoal">
                All Categories ({categories.length})
              </h2>
            </div>
            <div className="divide-y divide-charcoal/10">
              {categories.length === 0 ? (
                <div className="p-8 text-center text-sm text-charcoal/60">
                  No categories yet. Click "Load Default Demo Categories" or add one on the left.
                </div>
              ) : (
                categories.map((cat) => (
                  <div key={cat._id} className="flex items-center justify-between gap-4 p-4">
                    <div className="flex items-center gap-3">
                      {cat.image?.url ? (
                        <img
                          src={resolveImageUrl(cat.image.url)}
                          alt={cat.name}
                          className="h-12 w-12 rounded-md object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-md bg-beige" />
                      )}
                      <div>
                        <p className="font-medium text-charcoal">
                          {cat.name}{' '}
                          {!cat.isActive && (
                            <span className="ml-1 rounded bg-dusty-pink/20 px-2 py-0.5 text-[10px] text-dusty-pink-dark">
                              Hidden
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-charcoal/60">
                          {cat.productCount || 0} product(s) | Order: {cat.displayOrder || 0} | Slug: {cat.slug}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleActive(cat)}
                        title={cat.isActive ? 'Hide from storefront' : 'Show on storefront'}
                        className={`rounded-md p-2 ${
                          cat.isActive
                            ? 'text-sage-dark hover:bg-sage/15'
                            : 'text-charcoal/40 hover:bg-beige'
                        }`}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        title="Edit category"
                        className="rounded-md p-2 text-sage-dark hover:bg-sage/15"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        title="Delete category"
                        className="rounded-md p-2 text-dusty-pink-dark hover:bg-dusty-pink/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

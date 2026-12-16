import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, Star, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
const CONDITIONS = ['Like New', 'Excellent', 'Good'];

const INITIAL_FORM = {
  name: '',
  description: '',
  sku: '',
  brand: '',
  category: '',
  subcategory: '',
  sellingPrice: '',
  originalPrice: '',
  originalPriceVerified: true,
  images: [],
  sizes: ['M'],
  color: '',
  material: '',
  fit: '',
  condition: 'Excellent',
  measurements: { bust: '', waist: '', hips: '', length: '', shoulder: '', notes: '' },
  defects: 'None. Carefully inspected boutique garment.',
  stock: 1,
  lowStockThreshold: 1,
  isFeatured: false,
  isNewArrival: true,
  isBestSeller: false,
  isActive: true,
  isDraft: false,
  tags: '',
};

export default function ProductForm({ productId = null }) {
  const navigate = useNavigate();
  const isEdit = Boolean(productId);

  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    api.get('/admin/categories').then(({ data }) => {
      setCategories(data.categories || []);
    }).catch(() => {});

    if (isEdit) {
      api
        .get(`/admin/products/${productId}`)
        .then(({ data }) => {
          const p = data.product;
          setForm({
            name: p.name || '',
            description: p.description || '',
            sku: p.sku || '',
            brand: p.brand || '',
            category: p.category?._id || p.category || '',
            subcategory: p.subcategory || '',
            sellingPrice: p.sellingPrice ?? '',
            originalPrice: p.originalPrice ?? '',
            originalPriceVerified: Boolean(p.originalPriceVerified),
            images: p.images || [],
            sizes: p.sizes?.length ? p.sizes : ['M'],
            color: p.color || '',
            material: p.material || '',
            fit: p.fit || '',
            condition: p.condition || 'Excellent',
            measurements: {
              bust: p.measurements?.bust || '',
              waist: p.measurements?.waist || '',
              hips: p.measurements?.hips || '',
              length: p.measurements?.length || '',
              shoulder: p.measurements?.shoulder || '',
              notes: p.measurements?.notes || '',
            },
            defects: p.defects || '',
            stock: p.stock ?? 1,
            lowStockThreshold: p.lowStockThreshold ?? 1,
            isFeatured: Boolean(p.isFeatured),
            isNewArrival: Boolean(p.isNewArrival),
            isBestSeller: Boolean(p.isBestSeller),
            isActive: Boolean(p.isActive),
            isDraft: Boolean(p.isDraft),
            tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
          });
        })
        .catch((err) => {
          toast.error(err.message);
          navigate('/kriti/admin/products');
        })
        .finally(() => setLoading(false));
    }
  }, [isEdit, productId, navigate]);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach((f) => formData.append('images', f));

    setUploading(true);
    try {
      const { data } = await api.post('/admin/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const newImages = (data.images || []).map((img, idx) => ({
        ...img,
        isMain: form.images.length === 0 && idx === 0,
      }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...newImages] }));
      toast.success('Images uploaded!');
    } catch (err) {
      toast.error(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAddImageUrl = () => {
    const raw = imageUrlInput.trim();
    if (!raw) return;
    const urls = raw
      .split(/[\s,]+/)
      .map((u) => u.trim())
      .filter(Boolean);
    const validUrls = urls.filter(
      (u) => u.startsWith('https://') || u.startsWith('http://') || u.startsWith('/')
    );
    if (validUrls.length === 0) {
      toast.error('Please enter valid image URL(s).');
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        ...validUrls.map((url, idx) => ({
          url,
          publicId: '',
          isMain: prev.images.length === 0 && idx === 0,
        })),
      ],
    }));
    setImageUrlInput('');
    if (validUrls.length > 1) {
      toast.success(`Added ${validUrls.length} images`);
    }
  };

  const moveImage = (idx, dir) => {
    setForm((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, images: next };
    });
  };

  const setMainImage = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({ ...img, isMain: i === idx })),
    }));
  };

  const removeImage = (idx) => {
    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((i) => i.isMain)) {
        next[0].isMain = true;
      }
      return { ...prev, images: next };
    });
  };

  const toggleSize = (sz) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(sz);
      const next = exists ? prev.sizes.filter((s) => s !== sz) : [...prev.sizes, sz];
      return { ...prev, sizes: next.length ? next : [sz] };
    });
  };

  const computedDiscount =
    form.originalPriceVerified &&
    Number(form.originalPrice) > Number(form.sellingPrice) &&
    Number(form.sellingPrice) > 0
      ? Math.round(
          ((Number(form.originalPrice) - Number(form.sellingPrice)) /
            Number(form.originalPrice)) *
            100
        )
      : 0;

  const submitProduct = async (saveAsDraft = false) => {
    if (!form.name.trim() || !form.sku.trim() || !form.category || !form.sellingPrice) {
      toast.error('Product name, SKU, category, and selling price are required.');
      return;
    }
    if (form.images.length === 0) {
      toast.error('Please upload or add at least one product image.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        sellingPrice: Number(form.sellingPrice),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        stock: Number(form.stock),
        lowStockThreshold: Number(form.lowStockThreshold),
        isDraft: saveAsDraft,
        isActive: saveAsDraft ? false : form.isActive,
      };

      if (isEdit) {
        const { data } = await api.put(`/admin/products/${productId}`, payload);
        toast.success(data.message || 'Product updated!');
      } else {
        const { data } = await api.post('/admin/products', payload);
        toast.success(data.message || 'Product published!');
      }
      navigate('/kriti/admin/products');
    } catch (err) {
      toast.error(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-charcoal/65">Loading product form...</p>;
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
          <p className="text-xs text-charcoal/65">
            Active products appear immediately on THE MEOW FASHION storefront
          </p>
        </div>
      </div>

      {/* Basic Details */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">Basic Details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Product Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ivory Linen Wrap Midi Dress"
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Unique SKU *</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
              placeholder="e.g. TMF-DRS-101"
              className="input-boutique uppercase"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Brand</label>
            <input
              type="text"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="e.g. Zara (Curated)"
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-boutique"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Subcategory</label>
            <input
              type="text"
              value={form.subcategory}
              onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              placeholder="e.g. Midi Dresses"
              className="input-boutique"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Description *</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the garment style, fabric feel, and occasion..."
              className="input-boutique"
            />
          </div>
        </div>
      </div>

      {/* Pricing */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">Pricing &amp; Discount</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Selling Price (₹) *</label>
            <input
              type="number"
              min="1"
              value={form.sellingPrice}
              onChange={(e) => {
                const nextSell = e.target.value;
                const prevHadDiscount =
                  Number(form.originalPrice) > Number(form.sellingPrice || 0);
                setForm({
                  ...form,
                  sellingPrice: nextSell,
                  originalPriceVerified:
                    Number(form.originalPrice) > Number(nextSell || 0)
                      ? prevHadDiscount
                        ? form.originalPriceVerified
                        : true
                      : false,
                });
              }}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Original Price / Cut Price (₹)</label>
            <input
              type="number"
              min="0"
              value={form.originalPrice}
              onChange={(e) =>
                setForm({
                  ...form,
                  originalPrice: e.target.value,
                  originalPriceVerified: Number(e.target.value) > Number(form.sellingPrice || 0),
                })
              }
              placeholder="e.g. 999"
              className="input-boutique"
            />
          </div>
          <div className="flex flex-col justify-end">
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-charcoal/15 bg-cream/60 px-3 py-2.5 text-xs">
              <input
                type="checkbox"
                checked={form.originalPriceVerified}
                onChange={(e) =>
                  setForm({ ...form, originalPriceVerified: e.target.checked })
                }
                className="accent-sage-dark"
              />
              <span>
                Show Cut Price ({computedDiscount}% OFF)
              </span>
            </label>
          </div>
        </div>
        {Number(form.sellingPrice) > 0 && Number(form.originalPrice) > Number(form.sellingPrice) && (
          <div className="flex flex-wrap items-baseline gap-2 rounded-md bg-cream px-3 py-2 text-xs">
            <span className="text-charcoal/65">Storefront Preview:</span>
            <span className="font-bold text-charcoal">₹{form.sellingPrice}</span>
            {form.originalPriceVerified ? (
              <>
                <span className="text-charcoal/45 line-through">₹{form.originalPrice}</span>
                <span className="font-semibold text-dusty-pink-dark">({computedDiscount}% OFF)</span>
              </>
            ) : (
              <span className="text-charcoal/55">
                (Cut price &amp; % OFF hidden — check &ldquo;Show Cut Price&rdquo; above to display)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Images */}
      <div className="card-boutique space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-semibold">
            Product Images ({form.images.length})
          </h2>
          <p className="text-xs text-charcoal/60">
            Select multiple image files at once or paste one or more URLs. Customers can swipe or use arrows to browse them.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-secondary cursor-pointer">
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload Multiple Images'}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>

          <div className="flex flex-1 gap-2">
            <input
              type="text"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddImageUrl();
                }
              }}
              placeholder="Paste one or comma-separated image URLs..."
              className="input-boutique flex-1"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="btn-secondary px-4"
            >
              <Plus className="h-4 w-4" /> Add Image(s)
            </button>
          </div>
        </div>

        {form.images.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
            {form.images.map((img, idx) => (
              <div
                key={idx}
                className={`relative overflow-hidden rounded-xl border-2 ${
                  img.isMain ? 'border-sage-dark' : 'border-charcoal/10'
                }`}
              >
                <img
                  src={resolveImageUrl(img.url)}
                  alt={`Preview ${idx + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
                <div className="absolute left-2 top-2 flex items-center gap-1">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      className="rounded bg-white/90 p-1 text-charcoal shadow-sm"
                      title="Move earlier"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {idx < form.images.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      className="rounded bg-white/90 p-1 text-charcoal shadow-sm"
                      title="Move later"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setMainImage(idx)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${
                      img.isMain
                        ? 'bg-sage-dark text-white'
                        : 'bg-white/90 text-charcoal'
                    }`}
                  >
                    <Star className="h-3 w-3" /> {img.isMain ? 'Main' : 'Set Main'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="rounded-md bg-white/90 p-1 text-dusty-pink-dark"
                    title="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attributes & Measurements */}
      <div className="card-boutique space-y-5 p-6">
        <h2 className="font-serif text-lg font-semibold">Attributes &amp; Condition</h2>

        <div>
          <label className="mb-2 block text-xs font-medium">Available Sizes</label>
          <div className="flex flex-wrap gap-2">
            {SIZE_OPTIONS.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => toggleSize(sz)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium ${
                  form.sizes.includes(sz)
                    ? 'border-charcoal bg-charcoal text-white'
                    : 'border-charcoal/15 bg-white text-charcoal'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Condition</label>
            <select
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className="input-boutique"
            >
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Color</label>
            <input
              type="text"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Material</label>
            <input
              type="text"
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Fit</label>
            <input
              type="text"
              value={form.fit}
              onChange={(e) => setForm({ ...form, fit: e.target.value })}
              className="input-boutique"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium">Garment Measurements</label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {['bust', 'waist', 'hips', 'length', 'shoulder', 'notes'].map((mKey) => (
              <input
                key={mKey}
                type="text"
                placeholder={`${mKey.charAt(0).toUpperCase() + mKey.slice(1)} (e.g. 36 in)`}
                value={form.measurements[mKey]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    measurements: { ...form.measurements, [mKey]: e.target.value },
                  })
                }
                className="input-boutique"
              />
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Defects or Wear Description
          </label>
          <input
            type="text"
            value={form.defects}
            onChange={(e) => setForm({ ...form, defects: e.target.value })}
            className="input-boutique"
          />
        </div>
      </div>

      {/* Inventory & Visibility */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">Inventory &amp; Merchandising</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Available Stock</label>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Low Stock Alert Threshold</label>
            <input
              type="number"
              min="0"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">
              Tags (comma separated: vintage, everyday, party, premium)
            </label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="input-boutique"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium">
          {[
            ['isActive', 'Active on Storefront'],
            ['isFeatured', 'Featured Product'],
            ['isNewArrival', 'New Arrival'],
            ['isBestSeller', 'Best Seller'],
          ].map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                className="accent-sage-dark"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => navigate('/kriti/admin/products')}
          className="btn-secondary"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => submitProduct(true)}
          className="btn-secondary"
        >
          Save as Draft
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => submitProduct(false)}
          className="btn-primary px-8"
        >
          {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Save & Publish Product'}
        </button>
      </div>
    </div>
  );
}

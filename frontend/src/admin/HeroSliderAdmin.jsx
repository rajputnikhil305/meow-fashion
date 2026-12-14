import { useEffect, useState } from 'react';
import {
  Upload,
  Plus,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { DEFAULT_STORE_CONFIG } from '../config/storeConfig';

const normalizeOrderedSlides = (list = []) =>
  list
    .slice()
    .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
    .map((s, idx) => ({ ...s, sortOrder: idx + 1 }));

export default function HeroSliderAdmin() {
  const { settings, refreshSettings } = useStoreSettings();
  const [slides, setSlides] = useState(() =>
    normalizeOrderedSlides(
      settings?.heroSlides?.length ? settings.heroSlides : DEFAULT_STORE_CONFIG.heroSlides
    )
  );
  const [autoplayMs, setAutoplayMs] = useState(settings?.heroAutoplayMs || 3500);
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  useEffect(() => {
    refreshSettings(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const incoming =
      settings?.heroSlides?.length > 0
        ? settings.heroSlides
        : DEFAULT_STORE_CONFIG.heroSlides;
    setSlides(normalizeOrderedSlides(incoming));
    setAutoplayMs(settings?.heroAutoplayMs || 3500);
  }, [settings]);

  const updateSlide = (idx, field, value) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const reorderSlide = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= slides.length || fromIdx === toIdx) return;
    setSlides((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
    });
  };

  const handlePriorityChange = (idx, rawPriority) => {
    const targetPos = Math.min(slides.length, Math.max(1, parseInt(rawPriority, 10) || 1)) - 1;
    reorderSlide(idx, targetPos);
  };

  const [uploadingIdx, setUploadingIdx] = useState(null);

  const handleUploadImage = async (idx, field, file) => {
    if (!file) return;
    setUploadingIdx(`${idx}-${field}`);
    const formData = new FormData();
    formData.append('images', file);
    try {
      const { data } = await api.post('/admin/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = data.images?.[0]?.url;
      if (url) {
        setSlides((prev) =>
          prev.map((s, i) =>
            i === idx
              ? {
                  ...s,
                  [field]: url,
                  ...(field === 'desktopImage' ? { mobileImage: url } : {}),
                }
              : s
          )
        );
        toast.success('Banner image uploaded. Click Save Slider to publish.');
      }
    } catch (err) {
      toast.error(err.message || 'Could not upload banner image.');
    } finally {
      setUploadingIdx(null);
    }
  };

  const addSlide = () => {
    setSlides((prev) => [
      ...prev,
      {
        accentLabel: 'THE MEOW FASHION',
        headline: 'NEW COLLECTION',
        supportingText: 'Handpicked boutique styles curated for you.',
        ctaText: 'SHOP NOW',
        ctaLink: '/shop',
        desktopImage: '/banners/deals-campaign.jpg',
        mobileImage: '/banners/deals-campaign.jpg',
        sortOrder: prev.length + 1,
        ctaOnly: false,
        isActive: true,
      },
    ]);
  };

  const removeSlide = (idx) => {
    if (slides.length <= 1) {
      toast.error('At least one hero banner is required.');
      return;
    }
    setSlides((prev) =>
      prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, sortOrder: i + 1 }))
    );
  };

  const resetToDefaultBanners = () => {
    setSlides(normalizeOrderedSlides(DEFAULT_STORE_CONFIG.heroSlides));
    setAutoplayMs(3500);
    toast.success('Loaded default campaign banners. Click Save Slider to publish.');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ordered = slides.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
      await api.put('/admin/settings', {
        heroSlides: ordered,
        heroAutoplayMs: Math.min(15000, Math.max(2500, Number(autoplayMs) || 3500)),
      });
      await refreshSettings(true);
      toast.success('Homepage slider saved and published.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Homepage Hero Slider Management
          </h1>
          <p className="text-xs text-charcoal/65">
            Add banners, upload images, toggle active status, and drag or set priority order (1, 2, 3...)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetToDefaultBanners}
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restore Default 3 Banners
          </button>
          <button type="button" onClick={addSlide} className="btn-secondary px-4 py-2 text-xs">
            <Plus className="h-4 w-4" /> Add Banner
          </button>
          <button type="submit" disabled={saving} className="btn-primary px-6 py-2 text-xs">
            {saving ? 'Saving...' : 'Save Slider'}
          </button>
        </div>
      </div>

      <div className="card-boutique flex flex-wrap items-center gap-4 p-5 text-sm">
        <label className="font-medium">Auto-Play Duration (ms):</label>
        <input
          type="number"
          min="2500"
          max="15000"
          step="500"
          value={autoplayMs}
          onChange={(e) => setAutoplayMs(e.target.value)}
          className="input-boutique w-36"
        />
        <span className="text-xs text-charcoal/60">
          Recommended: 3500ms (3.5 seconds). Drag cards below or edit Order # to sort priority.
        </span>
      </div>

      {slides.map((slide, idx) => (
        <div
          key={slide._id || `slide-${idx}`}
          draggable
          onDragStart={() => setDragIdx(idx)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragIdx !== null && dragIdx !== idx) {
              reorderSlide(dragIdx, idx);
            }
            setDragIdx(null);
          }}
          onDragEnd={() => setDragIdx(null)}
          className={`card-boutique space-y-4 p-6 transition ${
            dragIdx === idx ? 'opacity-60 ring-2 ring-sage' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span
                className="cursor-grab rounded p-1 text-charcoal/50 hover:bg-cream hover:text-charcoal active:cursor-grabbing"
                title="Drag to reorder"
              >
                <GripVertical className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-lg font-bold">
                Banner #{idx + 1} {slide.headline ? `— ${slide.headline}` : ''}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <label className="font-medium text-charcoal/70">Order / Priority:</label>
                <input
                  type="number"
                  min="1"
                  max={slides.length}
                  value={idx + 1}
                  onChange={(e) => handlePriorityChange(idx, e.target.value)}
                  className="input-boutique w-14 py-1 text-center text-xs font-semibold"
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => reorderSlide(idx, idx - 1)}
                  className="rounded border border-charcoal/15 p-1 text-charcoal/75 hover:bg-cream disabled:opacity-35"
                  title="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === slides.length - 1}
                  onClick={() => reorderSlide(idx, idx + 1)}
                  className="rounded border border-charcoal/15 p-1 text-charcoal/75 hover:bg-cream disabled:opacity-35"
                  title="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={slide.isActive !== false}
                  onChange={(e) => updateSlide(idx, 'isActive', e.target.checked)}
                  className="accent-sage-dark"
                />
                Active
              </label>

              <button
                type="button"
                onClick={() => removeSlide(idx)}
                className="rounded-md p-1.5 text-dusty-pink-dark hover:bg-dusty-pink/15"
                title="Delete banner"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Accent Label</label>
              <input
                type="text"
                value={slide.accentLabel || ''}
                onChange={(e) => updateSlide(idx, 'accentLabel', e.target.value)}
                className="input-boutique"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Headline *</label>
              <input
                type="text"
                required
                value={slide.headline || ''}
                onChange={(e) => updateSlide(idx, 'headline', e.target.value)}
                className="input-boutique"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">Supporting Text</label>
              <input
                type="text"
                value={slide.supportingText || ''}
                onChange={(e) => updateSlide(idx, 'supportingText', e.target.value)}
                className="input-boutique"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Button Text</label>
              <input
                type="text"
                value={slide.ctaText || ''}
                onChange={(e) => updateSlide(idx, 'ctaText', e.target.value)}
                className="input-boutique"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Button Link</label>
              <input
                type="text"
                value={slide.ctaLink || ''}
                onChange={(e) => updateSlide(idx, 'ctaLink', e.target.value)}
                className="input-boutique"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Desktop Image URL *</label>
              <input
                type="text"
                required
                value={slide.desktopImage || ''}
                onChange={(e) => updateSlide(idx, 'desktopImage', e.target.value)}
                className="input-boutique mb-2"
              />
              <label className="btn-secondary w-full cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" />
                {uploadingIdx === `${idx}-desktopImage` ? 'Uploading...' : 'Upload Desktop Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUploadImage(idx, 'desktopImage', e.target.files?.[0])}
                  className="hidden"
                />
              </label>
              {slide.desktopImage && (
                <img
                  src={resolveImageUrl(slide.desktopImage)}
                  alt="Desktop preview"
                  className="mt-2 aspect-[21/9] w-full rounded-md object-cover object-center"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Mobile Image URL</label>
              <input
                type="text"
                value={slide.mobileImage || ''}
                onChange={(e) => updateSlide(idx, 'mobileImage', e.target.value)}
                className="input-boutique mb-2"
              />
              <label className="btn-secondary w-full cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" />
                {uploadingIdx === `${idx}-mobileImage` ? 'Uploading...' : 'Upload Mobile Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleUploadImage(idx, 'mobileImage', e.target.files?.[0])}
                  className="hidden"
                />
              </label>
              {(slide.mobileImage || slide.desktopImage) && (
                <img
                  src={resolveImageUrl(slide.mobileImage || slide.desktopImage)}
                  alt="Mobile preview"
                  className="mt-2 aspect-[21/9] w-full rounded-md object-cover object-center"
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </form>
  );
}

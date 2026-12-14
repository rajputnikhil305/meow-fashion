import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';

export default function CampaignPosterAdmin() {
  const { settings, refreshSettings } = useStoreSettings();
  const [poster, setPoster] = useState(
    settings?.campaignPoster || {
      heading: 'MEET YOUR NEW FAVORITE CLOSET.',
      supportingCopy: 'Beautiful finds. Affordable prices. A little more love for every outfit.',
      ctaText: 'EXPLORE THE COLLECTION',
      ctaLink: '/shop',
      imageUrl: '',
      isActive: true,
    }
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings?.campaignPoster) {
      setPoster(settings.campaignPoster);
    }
  }, [settings]);

  const handleUpload = async (file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('images', file);
    try {
      const { data } = await api.post('/admin/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = data.images?.[0]?.url;
      if (url) {
        setPoster((prev) => ({ ...prev, imageUrl: url }));
        toast.success('Poster image uploaded.');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { campaignPoster: poster });
      await refreshSettings();
      toast.success('Campaign poster updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Campaign Poster Management
          </h1>
          <p className="text-xs text-charcoal/65">
            Customize the homepage brand campaign poster or upload a replacement poster graphic
          </p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Poster'}
        </button>
      </div>

      <div className="card-boutique space-y-4 p-6">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={poster.isActive !== false}
            onChange={(e) => setPoster({ ...poster, isActive: e.target.checked })}
            className="accent-sage-dark"
          />
          Display Campaign Poster on Homepage
        </label>

        <div>
          <label className="mb-1 block text-xs font-medium">Poster Heading</label>
          <input
            type="text"
            value={poster.heading || ''}
            onChange={(e) => setPoster({ ...poster, heading: e.target.value })}
            className="input-boutique"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Supporting Copy</label>
          <textarea
            rows={2}
            value={poster.supportingCopy || ''}
            onChange={(e) => setPoster({ ...poster, supportingCopy: e.target.value })}
            className="input-boutique"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Button Text</label>
            <input
              type="text"
              value={poster.ctaText || ''}
              onChange={(e) => setPoster({ ...poster, ctaText: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Button Link</label>
            <input
              type="text"
              value={poster.ctaLink || ''}
              onChange={(e) => setPoster({ ...poster, ctaLink: e.target.value })}
              className="input-boutique"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Optional Replacement Poster Image (leave blank to show the official logo boutique poster)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={poster.imageUrl || ''}
              onChange={(e) => setPoster({ ...poster, imageUrl: e.target.value })}
              placeholder="Paste image URL or upload below..."
              className="input-boutique flex-1"
            />
            <label className="btn-secondary cursor-pointer text-xs">
              <Upload className="h-3.5 w-3.5" /> Upload Poster
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleUpload(e.target.files?.[0])}
                className="hidden"
              />
            </label>
            {poster.imageUrl && (
              <button
                type="button"
                onClick={() => setPoster({ ...poster, imageUrl: '' })}
                className="btn-secondary text-xs"
              >
                Clear Image
              </button>
            )}
          </div>
          {poster.imageUrl && (
            <img
              src={resolveImageUrl(poster.imageUrl)}
              alt="Campaign poster preview"
              className="mt-3 max-h-64 rounded-lg object-cover"
            />
          )}
        </div>
      </div>
    </form>
  );
}

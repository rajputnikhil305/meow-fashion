import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';

export default function StoreSettings() {
  const { settings, refreshSettings } = useStoreSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Send only fields managed by StoreSettings so heroSlides/faqs/metadata never conflict
      const payload = {
        storeName: form.storeName ?? '',
        storeSubtitle: form.storeSubtitle ?? '',
        tagline: form.tagline ?? '',
        storeLogo: form.storeLogo ?? '',
        storeDescription: form.storeDescription ?? '',
        announcementText: form.announcementText ?? '',
        announcementEnabled: Boolean(form.announcementEnabled),
        couponPromoText: form.couponPromoText ?? '',
        couponPromoEnabled: Boolean(form.couponPromoEnabled),
        ownerName: form.ownerName ?? '',
        contactEmail: form.contactEmail ?? '',
        contactPhone: form.contactPhone ?? '',
        businessAddress: form.businessAddress ?? '',
        instagramUrl: form.instagramUrl ?? '',
        facebookUrl: form.facebookUrl ?? '',
        whatsappNumber: form.whatsappNumber ?? '',
        shippingCharge: Number(form.shippingCharge ?? 31),
        freeShippingThreshold: Number(form.freeShippingThreshold ?? 999),
        aboutIntro: form.aboutIntro ?? '',
        aboutMission: form.aboutMission ?? '',
        aboutSustainability: form.aboutSustainability ?? '',
        aboutOwnerStory: form.aboutOwnerStory ?? '',
        shippingPolicy: form.shippingPolicy ?? '',
        returnPolicy: form.returnPolicy ?? '',
        privacyPolicy: form.privacyPolicy ?? '',
        termsAndConditions: form.termsAndConditions ?? '',
      };
      const { data } = await api.put('/admin/settings', payload);
      setForm(data.settings);
      await refreshSettings(true);
      toast.success(data.message || 'Settings saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Store Settings
          </h1>
          <p className="text-xs text-charcoal/65">
            Changes update your public navbar, announcement bar, footer, About Us, and policies
          </p>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Brand & Announcement */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">Brand &amp; Announcement Bar</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Store Name</label>
            <input
              type="text"
              value={form.storeName || ''}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Store Logo Path / URL</label>
            <input
              type="text"
              value={form.storeLogo || ''}
              onChange={(e) => setForm({ ...form, storeLogo: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Store Description</label>
            <textarea
              rows={2}
              value={form.storeDescription || ''}
              onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Announcement Bar Text</label>
            <input
              type="text"
              value={form.announcementText || ''}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="input-boutique"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={Boolean(form.announcementEnabled)}
              onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              className="accent-sage-dark"
            />
            Show Announcement Bar
          </label>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">
              Coupon Promotion Text (Optional extra line in Announcement &amp; Checkout)
            </label>
            <input
              type="text"
              value={form.couponPromoText || ''}
              onChange={(e) => setForm({ ...form, couponPromoText: e.target.value })}
              placeholder="e.g. Use code MEOW15 at checkout"
              className="input-boutique"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={Boolean(form.couponPromoEnabled)}
              onChange={(e) => setForm({ ...form, couponPromoEnabled: e.target.checked })}
              className="accent-sage-dark"
            />
            Show Coupon Offer Promo
          </label>
        </div>
      </div>

      {/* Owner & Contact Info */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">
          Owner &amp; Business Information (Empty fields stay hidden in public footer)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Owner Name</label>
            <input
              type="text"
              value={form.ownerName || ''}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              placeholder="Your Name"
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Contact Email</label>
            <input
              type="email"
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="boutique@example.com"
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Contact Phone</label>
            <input
              type="text"
              value={form.contactPhone || ''}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-sage-dark">
              WhatsApp Business Number * (Required for WhatsApp Checkout, e.g. 919876543210)
            </label>
            <input
              type="text"
              value={form.whatsappNumber || ''}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="e.g. 919876543210"
              className="input-boutique border-sage/40"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium">Business Address</label>
            <input
              type="text"
              value={form.businessAddress || ''}
              onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Instagram URL</label>
            <input
              type="text"
              value={form.instagramUrl || ''}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/yourhandle"
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Facebook URL</label>
            <input
              type="text"
              value={form.facebookUrl || ''}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/yourpage"
              className="input-boutique"
            />
          </div>
        </div>
      </div>

      {/* Shipping */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">Shipping Rules</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Standard Shipping Charge (₹) — shown on product pages &amp; checkout
            </label>
            <input
              type="number"
              min="0"
              value={form.shippingCharge ?? 31}
              onChange={(e) => setForm({ ...form, shippingCharge: Number(e.target.value) })}
              className="input-boutique"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Free Shipping Threshold (₹)</label>
            <input
              type="number"
              min="0"
              value={form.freeShippingThreshold ?? 999}
              onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
              className="input-boutique"
            />
          </div>
        </div>
      </div>

      {/* About & Policies */}
      <div className="card-boutique space-y-4 p-6">
        <h2 className="font-serif text-lg font-semibold">About Us &amp; Store Policies</h2>
        {[
          ['aboutIntro', 'About Introduction'],
          ['aboutMission', 'About Mission'],
          ['aboutSustainability', 'Sustainability Message'],
          ['aboutOwnerStory', 'Owner Story'],
          ['shippingPolicy', 'Shipping Policy'],
          ['returnPolicy', 'Return & Refund Policy'],
          ['privacyPolicy', 'Privacy Policy'],
          ['termsAndConditions', 'Terms & Conditions'],
        ].map(([field, label]) => (
          <div key={field}>
            <label className="mb-1 block text-xs font-medium">{label}</label>
            <textarea
              rows={3}
              value={form[field] || ''}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
              className="input-boutique"
            />
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary px-8">
          {saving ? 'Saving...' : 'Save All Store Settings'}
        </button>
      </div>
    </form>
  );
}

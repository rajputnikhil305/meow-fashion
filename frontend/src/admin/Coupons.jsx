import { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

const getDefaultExpiry = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
};

const createEmptyCoupon = () => ({
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscount: 0,
  expiresAt: getDefaultExpiry(),
  usageLimit: '',
  isActive: true,
});

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(createEmptyCoupon);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    api
      .get('/admin/coupons')
      .then(({ data }) => setCoupons(data.coupons || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discountValue: Number(form.discountValue),
      minOrderAmount: Number(form.minOrderAmount || 0),
      maxDiscount: Number(form.maxDiscount || 0),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingId) {
        await api.put(`/admin/coupons/${editingId}`, payload);
        toast.success('Coupon updated');
      } else {
        await api.post('/admin/coupons', payload);
        toast.success('Coupon created');
      }
      setForm(createEmptyCoupon());
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Could not save coupon');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'percentage',
      discountValue: coupon.discountValue ?? 10,
      minOrderAmount: coupon.minOrderAmount ?? 0,
      maxDiscount: coupon.maxDiscount ?? 0,
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : getDefaultExpiry(),
      usageLimit: coupon.usageLimit ?? '',
      isActive: Boolean(coupon.isActive),
    });
  };

  const toggleActive = async (coupon) => {
    try {
      await api.put(`/admin/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      toast.success(coupon.isActive ? 'Coupon deactivated' : 'Coupon activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await api.delete(`/admin/coupons/${coupon._id}`);
      if (editingId === coupon._id) {
        setEditingId(null);
        setForm(createEmptyCoupon());
      }
      toast.success('Coupon deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="card-boutique p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              {editingId ? 'Edit Discount Coupon' : 'Create Discount Coupon'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(createEmptyCoupon());
                }}
                className="text-xs font-medium text-charcoal/70 underline hover:text-charcoal"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium">Coupon Code *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MEOW15"
                className="input-boutique uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="e.g. 15% off boutique finds"
                className="input-boutique"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Discount Type</label>
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="input-boutique"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Value {form.discountType === 'percentage' ? '(%)' : '(₹)'} *
                </label>
                <input
                  type="number"
                  min="1"
                  max={form.discountType === 'percentage' ? 90 : undefined}
                  required
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Min Order (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Max Discount (₹, 0 = none)</label>
                <input
                  type="number"
                  min="0"
                  value={form.maxDiscount}
                  onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Expiration Date *</label>
                <input
                  type="date"
                  required
                  value={form.expiresAt}
                  onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Usage Limit</label>
                <input
                  type="number"
                  min="1"
                  placeholder="Unlimited"
                  value={form.usageLimit}
                  onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                  className="input-boutique"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-charcoal/10 bg-cream px-3 py-2.5 text-xs font-medium text-charcoal">
              <input
                type="checkbox"
                checked={Boolean(form.isActive)}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-sage-dark"
              />
              Activate coupon immediately for customers at checkout
            </label>

            <button type="submit" disabled={saving} className="btn-primary w-full">
              <Plus className="h-4 w-4" />{' '}
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Save Coupon Changes'
                  : 'Create Coupon'}
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="card-boutique overflow-hidden">
          <div className="border-b border-charcoal/10 px-6 py-4">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              Manage Coupons ({coupons.length})
            </h2>
          </div>
          <div className="divide-y divide-charcoal/10">
            {coupons.length === 0 ? (
              <p className="p-6 text-xs text-charcoal/60">No coupons created yet.</p>
            ) : (
              coupons.map((c) => {
                const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <div key={c._id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-sm">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-cream px-2.5 py-1 font-mono font-bold text-charcoal">
                          {c.code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold ${
                            c.isActive && !isExpired
                              ? 'bg-sage/15 text-sage-dark'
                              : 'bg-dusty-pink/20 text-dusty-pink-dark'
                          }`}
                        >
                          {c.isActive && !isExpired ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Active
                            </>
                          ) : isExpired ? (
                            'Expired'
                          ) : (
                            <>
                              <XCircle className="h-3 w-3" /> Inactive
                            </>
                          )}
                        </span>
                      </div>
                      {c.description && (
                        <p className="mt-1 text-xs text-charcoal/80">{c.description}</p>
                      )}
                      <p className="mt-1 text-xs text-charcoal/70">
                        {c.discountType === 'percentage'
                          ? `${c.discountValue}% off`
                          : `₹${c.discountValue} off`}
                        {c.maxDiscount > 0 ? ` (max ₹${c.maxDiscount})` : ''} • Min ₹{c.minOrderAmount} • Used{' '}
                        {c.usedCount}
                        {c.usageLimit ? `/${c.usageLimit}` : ''} • Expires{' '}
                        {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleActive(c)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                          c.isActive
                            ? 'border-charcoal/20 bg-white text-charcoal hover:bg-cream'
                            : 'border-sage bg-sage text-white hover:bg-sage-dark'
                        }`}
                      >
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(c)}
                        className="rounded-lg p-2 text-charcoal/70 hover:bg-beige"
                        title="Edit Coupon"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="rounded-lg p-2 text-dusty-pink-dark hover:bg-dusty-pink/15"
                        title="Delete Coupon"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

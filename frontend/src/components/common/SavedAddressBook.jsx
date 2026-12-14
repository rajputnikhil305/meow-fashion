import { useState } from 'react';
import { MapPin, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SavedAddressBook({ compact = false }) {
  const { user, refreshProfile } = useAuth();
  const [showAddForm, setShowAddForm] = useState(!compact);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    houseFlat: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: !(user?.addresses?.length > 0),
  });

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/auth/addresses', form);
      await refreshProfile();
      toast.success('Address saved to your account');
      setForm({
        label: 'Home',
        fullName: user?.name || '',
        phone: user?.phone || '',
        houseFlat: '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      if (compact) setShowAddForm(false);
    } catch (err) {
      toast.error(err.message || 'Could not save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      await api.patch(`/auth/addresses/${addressId}/default`);
      await refreshProfile();
      toast.success('Default address updated');
    } catch (err) {
      toast.error(err.message || 'Could not update default address.');
    }
  };

  const handleDelete = async (addressId) => {
    try {
      await api.delete(`/auth/addresses/${addressId}`);
      await refreshProfile();
      toast.success('Address removed');
    } catch (err) {
      toast.error(err.message || 'Could not delete address.');
    }
  };

  const addresses = user?.addresses || [];

  return (
    <div className="space-y-4">
      <div className="card-boutique p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-charcoal sm:text-xl">
            <MapPin className="h-4 w-4 text-sage-dark" /> Saved Addresses ({addresses.length})
          </h2>
          {compact && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="btn-secondary min-h-[34px] px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> {showAddForm ? 'Cancel' : 'Add New Address'}
            </button>
          )}
        </div>

        {addresses.length === 0 ? (
          <p className="text-xs text-charcoal/65 sm:text-sm">
            No saved addresses yet. Add one below for faster checkout.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className={`rounded-xl border p-4 text-sm transition ${
                  addr.isDefault
                    ? 'border-sage bg-sage/10'
                    : 'border-charcoal/15 bg-cream'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-charcoal">{addr.label || 'Address'}</span>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded bg-sage px-2 py-0.5 text-[10px] font-semibold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Default
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="text-[11px] font-medium text-sage-dark underline hover:text-charcoal"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(addr._id)}
                      className="text-charcoal/50 hover:text-dusty-pink-dark"
                      aria-label="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="font-medium text-charcoal/90">{addr.fullName}</p>
                <p className="mt-0.5 text-xs text-charcoal/75">
                  {[addr.houseFlat, addr.street].filter(Boolean).join(', ')}, {addr.city},{' '}
                  {addr.state} – {addr.postalCode}
                </p>
                <p className="mt-1 text-xs text-charcoal/70">Mobile: {addr.phone}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddForm && (
        <div className="card-boutique p-5 sm:p-6">
          <h3 className="mb-4 font-serif text-lg font-semibold text-charcoal">
            Add New Delivery Address
          </h3>
          <form onSubmit={handleAddAddress} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Label (Home / Work / Hostel)"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="input-boutique"
            />
            <input
              type="text"
              required
              placeholder="Full Name *"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-boutique"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-boutique"
            />
            <input
              type="text"
              required
              placeholder="House / Flat / Building *"
              value={form.houseFlat}
              onChange={(e) => setForm({ ...form, houseFlat: e.target.value })}
              className="input-boutique"
            />
            <input
              type="text"
              required
              placeholder="Street / Area / Landmark *"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              className="input-boutique sm:col-span-2"
            />
            <input
              type="text"
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input-boutique"
            />
            <input
              type="text"
              required
              placeholder="State *"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="input-boutique"
            />
            <input
              type="text"
              required
              placeholder="Pincode *"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              className="input-boutique"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-charcoal/80">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                className="accent-sage-dark"
              />
              Set as default delivery address
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Plus className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Address'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

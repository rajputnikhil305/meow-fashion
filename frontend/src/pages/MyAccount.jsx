import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, MapPin, Lock, Package, Heart, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageBackBar from '../components/common/PageBackBar';
import SavedAddressBook from '../components/common/SavedAddressBook';
import { maskEmail } from '../utils/maskEmail';

export default function MyAccount() {
  const { user, refreshProfile, logoutCustomer } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      await refreshProfile();
      toast.success(data.message || 'Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (data.token) localStorage.setItem('tmf_token', data.token);
      toast.success(data.message);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logoutCustomer();
    toast.success('Signed out');
    navigate('/');
  };

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar
        title={`My Account${user?.name ? ` (${user.name})` : ''}`}
        right={
          <button type="button" onClick={handleLogout} className="btn-secondary min-h-[34px] px-4 py-1.5 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <aside className="space-y-2 md:col-span-4 lg:col-span-3">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
              tab === 'profile' ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-beige/60'
            }`}
          >
            <User className="h-4 w-4" /> My Profile
          </button>
          <Link
            to="/orders"
            className="flex w-full items-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-medium text-charcoal transition hover:bg-beige/60"
          >
            <Package className="h-4 w-4" /> My Orders &amp; Tracking
          </Link>
          <Link
            to="/wishlist"
            className="flex w-full items-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-medium text-charcoal transition hover:bg-beige/60"
          >
            <Heart className="h-4 w-4" /> My Wishlist
          </Link>
          <button
            type="button"
            onClick={() => setTab('addresses')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
              tab === 'addresses' ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-beige/60'
            }`}
          >
            <MapPin className="h-4 w-4" /> Saved Addresses
          </button>
          <button
            type="button"
            onClick={() => setTab('password')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
              tab === 'password' ? 'bg-charcoal text-white' : 'bg-white text-charcoal hover:bg-beige/60'
            }`}
          >
            <Lock className="h-4 w-4" /> Change Password
          </button>
        </aside>

        <div className="md:col-span-8 lg:col-span-9">
          {tab === 'profile' && (
            <div className="card-boutique p-6 sm:p-8">
              <h2 className="mb-5 font-serif text-2xl font-bold text-charcoal">
                Edit Profile
              </h2>
              <form onSubmit={handleProfileSave} className="max-w-lg space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-charcoal/75">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="input-boutique"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-charcoal/75">
                    Email Address
                  </label>
                  <input
                    type="text"
                    disabled
                    value={maskEmail(user?.email)}
                    className="input-boutique bg-cream text-charcoal/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-charcoal/75">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="input-boutique"
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {tab === 'addresses' && <SavedAddressBook />}

          {tab === 'password' && (
            <div className="card-boutique p-6 sm:p-8">
              <h2 className="mb-5 font-serif text-2xl font-bold text-charcoal">
                Change Password
              </h2>
              <form onSubmit={handlePasswordChange} className="max-w-md space-y-4">
                <input
                  type="password"
                  required
                  placeholder="Current Password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                  }
                  className="input-boutique"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New Password (min 8 chars)"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                  }
                  className="input-boutique"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Confirm New Password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                  }
                  className="input-boutique"
                />
                <button type="submit" disabled={saving} className="btn-primary">
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

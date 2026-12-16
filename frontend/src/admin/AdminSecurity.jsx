import { useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, KeyRound, Mail, LogOut, Eye, EyeOff, CheckCircle2, Circle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const PASSWORD_RULES = [
  { label: 'At least 12 characters', test: (pw) => pw.length >= 12 && pw.length <= 128 },
  { label: 'One uppercase letter (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { label: 'One number (0–9)', test: (pw) => /[0-9]/.test(pw) },
  { label: 'One special character (!@#$...)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function AdminSecurity() {
  const { adminUser, updateAdminSession } = useAuth();
  const [newEmail, setNewEmail] = useState(adminUser?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);

  const normalizedEmail = newEmail.trim().toLowerCase();
  const emailChanged = Boolean(normalizedEmail && normalizedEmail !== (adminUser?.email || '').toLowerCase());
  const passwordChanged = Boolean(newPassword);
  const passwordValid = !passwordChanged || PASSWORD_RULES.every((r) => r.test(newPassword));

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password to confirm.');
      return;
    }
    if (!emailChanged && !passwordChanged) {
      toast.error('Enter a new admin email or a new password to update.');
      return;
    }
    if (passwordChanged && !passwordValid) {
      toast.error('New admin password does not meet all strength requirements.');
      return;
    }
    if (passwordChanged && newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const payload = { currentPassword };
      if (emailChanged) payload.newEmail = normalizedEmail;
      if (passwordChanged) {
        payload.newPassword = newPassword;
        payload.confirmPassword = confirmPassword;
      }
      const { data } = await api.put('/admin/security/credentials', payload);
      updateAdminSession(data.token, data.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNewEmail(data.user?.email || normalizedEmail);
      toast.success(data.message || 'Admin security credentials updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to update admin credentials.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeSessions = async () => {
    setRevoking(true);
    try {
      const { data } = await api.post('/admin/security/revoke-sessions');
      updateAdminSession(data.token, data.user);
      toast.success(data.message || 'All other admin sessions revoked.');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to revoke sessions.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-sage font-medium">
          <ShieldCheck className="h-4 w-4" />
          Admin Portal Security
        </div>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-charcoal">
          Admin Credentials & Session Control
        </h1>
        <p className="mt-1 text-sm text-charcoal/70">
          Rotate your administrator email or password anytime. Updating credentials or revoking sessions immediately signs out all other logged-in devices.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleUpdateCredentials}
          className="lg:col-span-7 space-y-5 rounded-md border border-beige bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-beige pb-3">
            <KeyRound className="h-4 w-4 text-sage" />
            <h2 className="font-serif text-lg font-medium text-charcoal">
              Update Admin Email & Password
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/80">
              Admin Sign-In Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
              <input
                type="email"
                autoComplete="username"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter admin email"
                className="input-boutique pl-9"
              />
            </div>
            <p className="mt-1 text-[11px] text-charcoal/60">
              Current active email: <span className="font-medium text-charcoal">{adminUser?.email}</span>. Admin portal credentials are isolated from storefront customer accounts.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/80">
              New Password (leave blank to keep current password)
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 12 characters with symbols"
                className="input-boutique pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/50 hover:text-charcoal"
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {passwordChanged && (
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal/80">
                Confirm New Password
              </label>
              <input
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="input-boutique"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/80">
              Current Password <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current admin password to verify"
                className="input-boutique pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/50 hover:text-charcoal"
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full py-2.5"
          >
            {saving ? 'Updating Credentials...' : 'Save Security Changes'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-md border border-beige bg-white p-6 shadow-sm">
            <h3 className="font-serif text-base font-medium text-charcoal">
              Admin Password Policy
            </h3>
            <p className="mt-1 text-xs text-charcoal/65">
              Every new admin password must meet these security rules:
            </p>
            <ul className="mt-3 space-y-2">
              {PASSWORD_RULES.map((rule) => {
                const met = passwordChanged && rule.test(newPassword);
                return (
                  <li
                    key={rule.label}
                    className={`flex items-center gap-2 text-xs ${
                      met ? 'text-emerald-700 font-medium' : 'text-charcoal/70'
                    }`}
                  >
                    {met ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-charcoal/30" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-md border border-beige bg-white p-6 shadow-sm space-y-3">
            <h3 className="font-serif text-base font-medium text-charcoal">
              Active Protections & Sessions
            </h3>
            <ul className="space-y-1.5 text-xs text-charcoal/75">
              <li>• Admin login tokens expire automatically after 12 hours.</li>
              <li>• Accounts lock for 15 minutes after 5 failed sign-in attempts.</li>
              <li>• Strict rate limiting is enforced on admin login and credential endpoints.</li>
            </ul>
            <button
              type="button"
              onClick={handleRevokeSessions}
              disabled={revoking}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded border border-charcoal/25 px-4 py-2.5 text-xs font-medium text-charcoal transition hover:bg-cream disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              {revoking ? 'Revoking Other Sessions...' : 'Revoke All Other Admin Sessions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

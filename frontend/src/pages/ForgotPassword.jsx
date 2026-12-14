import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, KeyRound, Mail } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import api from '../services/api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Email, 2: Enter 6-digit OTP, 3: Set New Password
  const [email, setEmail] = useState('');
  const [resetSession, setResetSession] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload =
        step === 2 && resetSession ? { resetSession } : { email: email.trim() };
      const { data } = await api.post('/auth/forgot-password', payload);
      if (data.resetSession) {
        setResetSession(data.resetSession);
      }
      // Clear plaintext email immediately so it does not remain in React state or UI
      setEmail('');
      toast.success(data.message);
      setStep(2);
    } catch (err) {
      toast.error(err.message || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      toast.error('Please enter the 6-digit OTP sent to your registered email.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-reset-otp', {
        resetSession,
        otp: cleanOtp,
      });
      toast.success(data.message || 'OTP verified.');
      setOtp(cleanOtp);
      setStep(3);
    } catch (err) {
      toast.error(err.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        resetSession,
        otp: otp.trim(),
        password,
        confirmPassword,
      });
      toast.success(data.message || 'Password updated successfully.');
      navigate('/login');
    } catch (err) {
      toast.error(err.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-10">
      <div className="card-boutique p-7 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-3 h-16 w-auto" />
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Forgot Password
          </h1>
          <p className="mt-1 text-xs text-charcoal/65">
            {step === 1 && 'Enter the registered email address used to create your account'}
            {step === 2 && 'Enter the 6-digit verification code sent to your registered inbox'}
            {step === 3 && 'Set a new secure password for your account'}
          </p>
        </div>

        {/* Step Indicator */}
        <div className="mb-5 grid grid-cols-3 gap-2 text-center text-[11px] font-medium">
          <div className={`rounded-md py-1.5 ${step >= 1 ? 'bg-charcoal text-white' : 'bg-cream text-charcoal/50'}`}>
            1. Email
          </div>
          <div className={`rounded-md py-1.5 ${step >= 2 ? 'bg-charcoal text-white' : 'bg-cream text-charcoal/50'}`}>
            2. 6-Digit OTP
          </div>
          <div className={`rounded-md py-1.5 ${step >= 3 ? 'bg-charcoal text-white' : 'bg-cream text-charcoal/50'}`}>
            3. New Password
          </div>
        </div>

        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal/75">
                Registered Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-boutique pl-10"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Sending OTP...' : 'Send 6-Digit OTP to Email'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-md border border-sage/30 bg-sage/10 p-3 text-xs leading-relaxed text-charcoal/80">
              Please check your email inbox (and spam folder) for the 6-digit verification code. It expires in 10 minutes.
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal/75">
                6-Digit OTP *
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  className="input-boutique pl-10 text-center text-base font-semibold tracking-[0.35em]"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setResetSession('');
                }}
                className="text-charcoal/65 underline hover:text-charcoal"
              >
                Change email
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleRequestOtp}
                className="font-medium text-sage-dark underline hover:text-charcoal"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal/75">
                New Password (min 8 characters) *
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="input-boutique pl-10"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal/75">
                Confirm New Password *
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="input-boutique pl-10"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs">
          <Link to="/login" className="text-sage-dark underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

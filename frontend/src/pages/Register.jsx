import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerCustomer(form);
      toast.success('Welcome to THE MEOW FASHION!');
      navigate('/account', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="card-boutique p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-3 h-24 w-auto" />
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            Create Your Account
          </h1>
          <p className="mt-1 text-xs text-charcoal/65">
            Discover Your Style. Love Every Find.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/75">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ananya Sharma"
              className="input-boutique"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/75">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="input-boutique"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/75">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input-boutique"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/75">
              Password (min 8 chars) *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="input-boutique"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-charcoal/75">
              Confirm Password *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="••••••••"
              className="input-boutique"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-charcoal/70">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-sage-dark underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Mail, Phone, MapPin, MessageCircle, Send, Instagram, Facebook } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';
import PageBackBar from '../components/common/PageBackBar';
import { formatSocialUrl } from '../utils/socialUrl';

export default function Contact() {
  const { settings } = useStoreSettings();
  const instagramHref = formatSocialUrl(settings?.instagramUrl, 'instagram');
  const facebookHref = formatSocialUrl(settings?.facebookUrl, 'facebook');
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      toast.success(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.message || 'Could not send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="Contact Us" />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="card-boutique space-y-4 p-6">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              Boutique Details
            </h2>
            <p className="text-sm text-charcoal/75">
              {settings?.storeName || 'THE MEOW FASHION'} –{' '}
              {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
            </p>

            {settings?.contactEmail && (
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-sage-dark" />
                <a href={`mailto:${settings.contactEmail}`} className="hover:underline">
                  {settings.contactEmail}
                </a>
              </div>
            )}

            {settings?.contactPhone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-sage-dark" />
                <a href={`tel:${settings.contactPhone}`} className="hover:underline">
                  {settings.contactPhone}
                </a>
              </div>
            )}

            {settings?.businessAddress && (
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 text-sage-dark" />
                <span>{settings.businessAddress}</span>
              </div>
            )}

            {settings?.whatsappNumber && (
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-sage w-full"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            )}

            {(instagramHref || facebookHref) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {instagramHref && (
                  <a
                    href={instagramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <Instagram className="h-4 w-4 text-dusty-pink-dark" /> Instagram
                  </a>
                )}
                {facebookHref && (
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <Facebook className="h-4 w-4 text-sage-dark" /> Facebook
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-boutique p-6 sm:p-8">
            <h2 className="mb-5 font-serif text-2xl font-bold text-charcoal">
              Send an Inquiry
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-charcoal/75">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                    className="input-boutique"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-boutique"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

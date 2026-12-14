import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Instagram, Facebook, MessageCircle } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { formatSocialUrl } from '../../utils/socialUrl';

export default function Footer() {
  const { settings } = useStoreSettings();
  const currentYear = new Date().getFullYear();
  const instagramHref = formatSocialUrl(settings?.instagramUrl, 'instagram');
  const facebookHref = formatSocialUrl(settings?.facebookUrl, 'facebook');

  const hasBusinessDetails = Boolean(
    settings?.ownerName ||
      settings?.contactEmail ||
      settings?.contactPhone ||
      settings?.businessAddress ||
      instagramHref ||
      facebookHref ||
      settings?.whatsappNumber
  );

  return (
    <footer className="border-t border-charcoal/10 bg-beige/60 text-charcoal">
      <div className="w-full px-4 py-6 md:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Column 1: Brand */}
          <div className="space-y-2.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="h-10 w-auto" showTextFallback={false} />
              <div>
                <h3 className="font-serif text-base font-bold tracking-wider text-charcoal">
                  {settings?.storeName || 'THE MEOW FASHION'}
                </h3>
                <p className="text-[10px] tracking-[0.2em] text-sage-dark">
                  {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
                </p>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-charcoal/75">
              {settings?.storeDescription}
            </p>
            <p className="font-serif text-xs italic text-sage-dark">
              &ldquo;{settings?.tagline || 'Discover Your Style. Love Every Find.'}&rdquo;
            </p>
          </div>

          {/* Column 2: Quick Links & Support */}
          <div>
            <h4 className="mb-2.5 font-serif text-sm font-semibold text-charcoal">
              Explore &amp; Support
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-charcoal/80">
              <li>
                <Link to="/" className="hover:text-sage-dark">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sage-dark">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-sage-dark">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:text-sage-dark">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/shop?collection=new-arrivals" className="hover:text-sage-dark">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-sage-dark">
                  Returns &amp; Refunds
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-sage-dark">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-sage-dark">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/faqs" className="hover:text-sage-dark">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-sage-dark">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact & Store Owner Information */}
          <div>
            <h4 className="mb-2.5 font-serif text-sm font-semibold text-charcoal">
              Store Contact &amp; Info
            </h4>
            <div className="space-y-1.5 text-xs text-charcoal/80">
              {settings?.ownerName && (
                <p>
                  <span className="text-charcoal/60">Owner:</span> {settings.ownerName}
                </p>
              )}

              {settings?.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="flex items-center gap-2 hover:text-sage-dark"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-sage-dark" />
                  <span>{settings.contactEmail}</span>
                </a>
              )}

              {settings?.contactPhone && (
                <a
                  href={`tel:${settings.contactPhone}`}
                  className="flex items-center gap-2 hover:text-sage-dark"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-sage-dark" />
                  <span>{settings.contactPhone}</span>
                </a>
              )}

              {settings?.businessAddress && (
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-dark" />
                  <span>{settings.businessAddress}</span>
                </p>
              )}

              {(instagramHref || facebookHref || settings?.whatsappNumber) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {instagramHref && (
                    <a
                      href={instagramHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-charcoal/15 bg-white px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-cream"
                    >
                      <Instagram className="h-3 w-3 text-dusty-pink-dark" /> Instagram
                    </a>
                  )}
                  {facebookHref && (
                    <a
                      href={facebookHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-charcoal/15 bg-white px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-cream"
                    >
                      <Facebook className="h-3 w-3 text-sage-dark" /> Facebook
                    </a>
                  )}
                  {settings?.whatsappNumber && (
                    <a
                      href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-charcoal/15 bg-white px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-cream"
                    >
                      <MessageCircle className="h-3 w-3 text-sage-dark" /> WhatsApp
                    </a>
                  )}
                </div>
              )}

              {!hasBusinessDetails && (
                <p className="text-xs text-charcoal/55">
                  Reach us anytime through our{' '}
                  <Link to="/contact" className="underline hover:text-sage-dark">
                    Contact Us
                  </Link>{' '}
                  page.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-charcoal/10 pt-4 text-[11px] text-charcoal/65 sm:flex-row">
          <p>
            &copy; {currentYear} {settings?.storeName || 'THE MEOW FASHION'} -{' '}
            {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}. All rights reserved.
          </p>
          <p>Curated Women&apos;s Boutique Fashion</p>
        </div>
      </div>
    </footer>
  );
}

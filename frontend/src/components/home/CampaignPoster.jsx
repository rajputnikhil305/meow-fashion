import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { resolveImageUrl } from '../../services/api';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { DEFAULT_STORE_CONFIG } from '../../config/storeConfig';

export default function CampaignPoster() {
  const { settings } = useStoreSettings();
  const poster = settings?.campaignPoster || DEFAULT_STORE_CONFIG.campaignPoster;

  if (poster.isActive === false) return null;

  return (
    <section className="w-full px-4 py-8 md:px-8 md:py-10 lg:px-12">
      <div className="relative overflow-hidden rounded-xl border border-charcoal/15 bg-cream shadow-sm">
        {/* Decorative Sage & Dusty Pink Editorial Corner Framing */}
        <div className="pointer-events-none absolute inset-3 rounded-lg border border-sage/30 sm:inset-4" />

        {poster.imageUrl ? (
          <div className="grid grid-cols-1 items-center lg:grid-cols-12">
            <div className="relative z-10 flex flex-col items-center space-y-4 p-8 text-center sm:p-12 lg:col-span-6 lg:items-start lg:text-left">
              <BrandLogo className="h-20 w-auto" showTextFallback={false} />
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-sage-dark">
                {settings?.storeName || 'THE MEOW FASHION'} | {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
              </p>
              <h2 className="font-serif text-3xl font-bold leading-tight text-charcoal sm:text-4xl">
                {poster.heading}
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-charcoal/80">
                {poster.supportingCopy}
              </p>
              <Link
                to={poster.ctaLink || '/shop'}
                className="btn-primary px-7 py-3 text-xs uppercase tracking-[0.15em]"
              >
                {poster.ctaText || 'EXPLORE THE COLLECTION'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="aspect-[4/3] w-full overflow-hidden lg:col-span-6 lg:aspect-auto lg:h-full">
              <img
                src={resolveImageUrl(poster.imageUrl)}
                alt={poster.heading}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        ) : (
          <div className="relative z-10 grid grid-cols-1 items-center gap-8 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-12">
            {/* Left: Official Logo + Fashion Hanger/Botanical Illustration */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="relative rounded-xl border border-dusty-pink/35 bg-white p-5 shadow-sm sm:p-6">
                <BrandLogo className="h-36 w-auto sm:h-44" showTextFallback={false} />
                <div className="mt-3 flex items-center justify-center gap-3 border-t border-charcoal/10 pt-3">
                  {/* Minimal Decorative Hanger SVG */}
                  <svg
                    viewBox="0 0 64 36"
                    className="h-6 w-10 text-sage-dark"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M32 6a4 4 0 1 1 3 6.6V15l24 13a2 2 0 0 1-1 3.7H6a2 2 0 0 1-1-3.7l24-13v-2" />
                  </svg>
                  <span className="h-3 w-3 rounded-sm bg-dusty-pink/70" />
                  <span className="h-3 w-3 rounded-sm bg-sage/70" />
                  {/* Minimal Botanical Leaf SVG */}
                  <svg
                    viewBox="0 0 36 36"
                    className="h-6 w-6 text-dusty-pink-dark"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M6 30C6 16 16 6 30 6c0 14-10 24-24 24Z" />
                    <path d="M6 30L22 14" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Right: Poster Typography & CTA */}
            <div className="flex flex-col items-center space-y-4 text-center lg:col-span-7 lg:items-start lg:text-left">
              <div className="inline-flex items-center gap-2 border border-sage/35 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-sage-dark">
                <span>{settings?.storeName || 'THE MEOW FASHION'}</span>
                <span>|</span>
                <span>{settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}</span>
              </div>

              <h2 className="font-serif text-3xl font-bold leading-tight text-charcoal sm:text-4xl lg:text-5xl">
                {poster.heading}
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-charcoal/80 sm:text-base">
                {poster.supportingCopy}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
                <Link
                  to={poster.ctaLink || '/shop'}
                  className="btn-primary px-8 py-3.5 text-xs uppercase tracking-[0.16em]"
                >
                  {poster.ctaText || 'EXPLORE THE COLLECTION'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/about"
                  className="btn-secondary px-6 py-3.5 text-xs uppercase tracking-[0.14em]"
                >
                  OUR STORY
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

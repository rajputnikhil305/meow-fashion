import { Link } from 'react-router-dom';
import { Leaf, Sparkles, HeartHandshake } from 'lucide-react';
import { useStoreSettings } from '../context/StoreSettingsContext';
import PageBackBar from '../components/common/PageBackBar';

export default function About() {
  const { settings } = useStoreSettings();

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title={`About ${settings?.storeName || 'THE MEOW FASHION'}`} />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl">
          <img
            src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80"
            alt="Curated boutique clothing rack"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-center space-y-5">
          <h2 className="font-serif text-2xl font-bold text-charcoal">
            Curated Women&apos;s Boutique Fashion
          </h2>
          <p className="text-sm leading-relaxed text-charcoal/80">
            {settings?.aboutIntro}
          </p>
          <p className="text-sm leading-relaxed text-charcoal/80">
            {settings?.aboutMission}
          </p>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card-boutique p-6">
          <Leaf className="mb-3 h-6 w-6 text-sage-dark" />
          <h3 className="font-serif text-lg font-semibold">Sustainable Fashion</h3>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
            {settings?.aboutSustainability}
          </p>
        </div>

        <div className="card-boutique p-6">
          <Sparkles className="mb-3 h-6 w-6 text-dusty-pink-dark" />
          <h3 className="font-serif text-lg font-semibold">Affordable Quality</h3>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
            Great style shouldn&apos;t cost the earth. We price our handpicked pieces honestly so you can refresh your wardrobe mindfully.
          </p>
        </div>

        <div className="card-boutique p-6">
          <HeartHandshake className="mb-3 h-6 w-6 text-sage-dark" />
          <h3 className="font-serif text-lg font-semibold">Founder&apos;s Note</h3>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
            {settings?.aboutOwnerStory}
          </p>
          {settings?.ownerName && (
            <p className="mt-3 text-xs font-semibold text-charcoal">
              - {settings.ownerName}
            </p>
          )}
        </div>
      </div>

      <div className="mt-12 text-center">
        <Link to="/shop" className="btn-primary px-8 py-3.5">
          Explore the Boutique
        </Link>
      </div>
    </div>
  );
}

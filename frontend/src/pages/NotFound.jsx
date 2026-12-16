import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageBackBar from '../components/common/PageBackBar';
import { SeoHead } from '../components/common/SeoManager';

export default function NotFound() {
  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <SeoHead title="Page Not Found | THE MEOW FASHION" noIndex />
      <PageBackBar title="Page Not Found" />
      <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sage-dark">
        404 Error
      </p>
      <h1 className="mt-2 font-serif text-4xl font-bold text-charcoal">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm text-charcoal/75">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          Back to Home
        </Link>
        <Link to="/shop" className="btn-secondary">
          Shop All Clothing <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Leaf,
  ShieldCheck,
  Tag,
  Layers,
  ChevronDown,
  Star,
  BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useAuth } from '../context/AuthContext';
import { STYLE_COLLECTIONS } from '../config/storeConfig';
import HeroSlider from '../components/home/HeroSlider';
import CampaignPoster from '../components/home/CampaignPoster';
import ProductCard from '../components/products/ProductCard';
import QuickViewModal from '../components/products/QuickViewModal';
import HorizontalCarousel from '../components/common/HorizontalCarousel';
import {
  CategoryGridSkeleton,
  ProductGridSkeleton,
  JournalGridSkeleton,
} from '../components/common/SkeletonLoaders';

const HOME_CACHE_KEY = 'tmf_home_sections_cache';

const readHomeCache = () => {
  try {
    const raw = localStorage.getItem(HOME_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function Home() {
  const { categories, settings, loading: loadingSettings } = useStoreSettings();
  const { isAuthenticated } = useAuth();

  const initialCache = readHomeCache();
  const [newArrivals, setNewArrivals] = useState(() => initialCache?.newArrivals || []);
  const [trending, setTrending] = useState(() => initialCache?.trending || []);
  const [bestDeals, setBestDeals] = useState(() => initialCache?.bestDeals || []);
  const [posts, setPosts] = useState(() => initialCache?.posts || []);
  const [reviews, setReviews] = useState(() => initialCache?.reviews || []);
  const [loadingProducts, setLoadingProducts] = useState(() => !initialCache);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.get('/products?collection=new-arrivals&limit=12&facets=0'),
      api.get('/products?sort=popularity&limit=12&facets=0'),
      api.get('/products?collection=best-deals&limit=12&facets=0'),
      api.get('/blog?limit=4'),
      api.get('/reviews'),
    ])
      .then(([arrRes, trendRes, dealsRes, blogRes, revRes]) => {
        if (!active) return;
        const nextNew = arrRes.status === 'fulfilled' ? arrRes.value.data.products || [] : null;
        const nextTrend = trendRes.status === 'fulfilled' ? trendRes.value.data.products || [] : null;
        const nextDeals = dealsRes.status === 'fulfilled' ? dealsRes.value.data.products || [] : null;
        const nextPosts = blogRes.status === 'fulfilled' ? blogRes.value.data.posts || [] : null;
        const nextReviews = revRes.status === 'fulfilled' ? revRes.value.data.reviews || [] : null;

        if (nextNew !== null) setNewArrivals(nextNew);
        if (nextTrend !== null) setTrending(nextTrend);
        if (nextDeals !== null) setBestDeals(nextDeals);
        if (nextPosts !== null) setPosts(nextPosts);
        if (nextReviews !== null) setReviews(nextReviews);

        try {
          const prev = readHomeCache() || {};
          localStorage.setItem(
            HOME_CACHE_KEY,
            JSON.stringify({
              newArrivals: nextNew ?? prev.newArrivals ?? [],
              trending: nextTrend ?? prev.trending ?? [],
              bestDeals: nextDeals ?? prev.bestDeals ?? [],
              posts: nextPosts ?? prev.posts ?? [],
              reviews: nextReviews ?? prev.reviews ?? [],
            })
          );
        } catch {
          // Ignore storage quota errors
        }
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.comment.trim()) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', reviewForm);
      toast.success(data.message);
      setReviewForm({ rating: 5, title: '', comment: '' });
    } catch (err) {
      toast.error(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const faqs = settings?.faqs || [];

  return (
    <div>
      {/* Mobile & Tablet (< 1280px, Home Page Only): Full-Width 64x64 Mini-Category Strip */}
      {categories.length > 0 && (
        <div className="no-scrollbar flex w-full items-start gap-3 overflow-x-auto border-b border-charcoal/10 bg-white px-3 py-2.5 md:grid md:auto-cols-fr md:grid-flow-col md:gap-2 md:px-6 xl:hidden">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/shop?category=${cat.slug}`}
              className="flex shrink-0 flex-col items-center gap-1 md:w-full"
            >
              <div className="mx-auto h-16 w-16 overflow-hidden rounded-xl border border-charcoal/10 bg-beige/40">
                {cat.image?.url ? (
                  <img
                    src={resolveImageUrl(cat.image.url)}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-charcoal/60">
                    {cat.name.slice(0, 4)}
                  </div>
                )}
              </div>
              <span className="w-16 truncate text-center text-[11px] font-medium text-charcoal md:w-full md:px-1">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      )}

      {/* 3. Large Three-Slide Hero Banner */}
      <HeroSlider />

      {/* 4. Shop by Category (Compact Myntra-inspired tiles) */}
      <section className="w-full px-4 py-5 md:px-8 md:py-7 lg:px-12">
        <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sage-dark">
              Curated Wardrobe
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-bold text-charcoal sm:text-2xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal hover:text-sage-dark sm:text-sm"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingSettings && categories.length === 0 ? (
          <CategoryGridSkeleton count={8} />
        ) : categories.length === 0 ? (
          <div className="rounded-lg border border-dashed border-charcoal/20 bg-cream p-6 text-center text-sm text-charcoal/70">
            Boutique categories will be available shortly.
          </div>
        ) : (
          <HorizontalCarousel
            ariaLabel="Shop by Category carousel"
            trackClassName="gap-2.5 sm:gap-3"
            mobileScrollHint
          >
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/shop?category=${cat.slug}`}
                className="group card-hover w-[132px] shrink-0 snap-start overflow-hidden rounded-lg shadow-sm sm:w-[155px] md:w-[175px] xl:w-[185px]"
              >
                <div className="aspect-square max-h-[220px] w-full overflow-hidden bg-beige/50">
                  {cat.image?.url ? (
                    <img
                      src={resolveImageUrl(cat.image.url)}
                      alt={cat.name}
                      loading="lazy"
                      draggable={false}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-beige text-xs text-charcoal/50">
                      {cat.name}
                    </div>
                  )}
                </div>
                <div className="bg-white p-2 text-center">
                  <h3 className="truncate font-serif text-xs font-semibold text-charcoal">
                    {cat.name}
                  </h3>
                  <span className="mt-0.5 block truncate text-[10px] font-medium text-sage-dark">
                    {typeof cat.productCount === 'number' && cat.productCount > 0
                      ? `${cat.productCount} Styles`
                      : 'Explore'}
                  </span>
                </div>
              </Link>
            ))}
          </HorizontalCarousel>
        )}
      </section>

      {/* 5. Shop by Style (Placed right below Shop by Category) */}
      <section className="border-y border-charcoal/10 bg-white/70 py-7 sm:py-9">
        <div className="w-full px-4 md:px-8 lg:px-12">
          <div className="mb-4 flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sage-dark">
                Curated Aesthetics
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-bold text-charcoal sm:text-2xl">
                Shop by Style
              </h2>
            </div>
          </div>

          <HorizontalCarousel
            ariaLabel="Shop by Style carousel"
            trackClassName="gap-2.5 sm:gap-3"
            mobileScrollHint
            fadeColor="from-white"
          >
            {STYLE_COLLECTIONS.map((style) => (
              <Link
                key={style.slug}
                to={`/shop?collection=${style.slug}`}
                className="group card-hover w-[140px] shrink-0 snap-start overflow-hidden rounded-lg shadow-sm sm:w-[165px] md:w-[190px] xl:w-[215px]"
              >
                <div className="aspect-square max-h-[220px] w-full overflow-hidden bg-beige/40">
                  <img
                    src={style.image}
                    alt={style.title}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="p-2 text-center">
                  <h3 className="truncate font-serif text-xs font-semibold text-charcoal">
                    {style.title}
                  </h3>
                  <p className="mt-0.5 truncate text-[10px] text-charcoal/65">{style.subtitle}</p>
                </div>
              </Link>
            ))}
          </HorizontalCarousel>
        </div>
      </section>

      {/* 6. New Arrivals (Compact boxes) */}
      <section className="w-full px-4 py-7 md:px-8 md:py-10 lg:px-12">
        <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dusty-pink-dark">
              Freshly Added
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-bold text-charcoal sm:text-2xl">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?collection=new-arrivals"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal hover:text-sage-dark sm:text-sm"
          >
            Shop New Arrivals <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingProducts ? (
          <ProductGridSkeleton count={6} carousel />
        ) : newArrivals.length === 0 ? (
          <div className="rounded-lg border border-dashed border-charcoal/20 bg-cream p-6 text-center text-sm text-charcoal/70">
            No active products listed yet.
          </div>
        ) : (
          <HorizontalCarousel ariaLabel="New Arrivals carousel" autoScroll autoStepMs={2600}>
            {newArrivals.map((product) => (
              <div
                key={product._id}
                className="w-[170px] shrink-0 sm:w-[210px] md:w-[230px] xl:w-[245px]"
              >
                <ProductCard
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              </div>
            ))}
          </HorizontalCarousel>
        )}
      </section>

      {/* 7. Trending Boutique Finds (Compact boxes) */}
      <section className="border-y border-charcoal/10 bg-white/70 py-7 sm:py-10">
        <div className="w-full px-4 md:px-8 lg:px-12">
          <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sage-dark">
                Popular Picks
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-bold text-charcoal sm:text-2xl">
                Trending Boutique Finds
              </h2>
            </div>
            <Link
              to="/shop?sort=popularity"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal hover:text-sage-dark sm:text-sm"
            >
              Explore All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingProducts ? (
            <ProductGridSkeleton count={6} carousel />
          ) : (
            <HorizontalCarousel ariaLabel="Trending Boutique Finds carousel" autoScroll autoStepMs={2800}>
              {trending.map((product) => (
                <div
                  key={product._id}
                  className="w-[170px] shrink-0 sm:w-[210px] md:w-[230px] xl:w-[245px]"
                >
                  <ProductCard
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                </div>
              ))}
            </HorizontalCarousel>
          )}
        </div>
      </section>

      {/* 8. Special Personal Brand Campaign Poster */}
      <CampaignPoster />

      {/* 9. Best Deals (Compact boxes) */}
      {bestDeals.length > 0 && (
        <section className="w-full px-4 py-7 md:px-8 md:py-10 lg:px-12">
          <div className="mb-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dusty-pink-dark">
                Budget-Friendly Picks
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-bold text-charcoal sm:text-2xl">
                Best Deals
              </h2>
            </div>
            <Link
              to="/shop?collection=best-deals"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal hover:text-sage-dark sm:text-sm"
            >
              View All Deals <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <HorizontalCarousel ariaLabel="Best Deals carousel" autoScroll autoStepMs={3000}>
            {bestDeals.map((product) => (
              <div
                key={product._id}
                className="w-[170px] shrink-0 sm:w-[210px] md:w-[230px] xl:w-[245px]"
              >
                <ProductCard
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              </div>
            ))}
          </HorizontalCarousel>
        </section>
      )}

      {/* 10. Why Choose THE MEOW FASHION? */}
      <section className="border-y border-charcoal/10 bg-beige/50 py-10 sm:py-14">
        <div className="w-full px-4 md:px-8 lg:px-12">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
              Our Standards
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
              Why Choose {settings?.storeName || 'THE MEOW FASHION'}?
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Tag,
                title: 'Affordable Fashion',
                desc: 'Quality curated clothing priced honestly for everyday budgets.',
              },
              {
                icon: Layers,
                title: 'Exclusive Boutique Finds',
                desc: 'Most items have only 1 piece in stock, carefully handpicked for wearability.',
              },
              {
                icon: ShieldCheck,
                title: 'Carefully Inspected Pieces',
                desc: 'Every garment is cleaned, steamed, graded, and listed with exact measurements.',
              },
              {
                icon: Leaf,
                title: 'Sustainable Shopping',
                desc: 'Extending the life of wearable garments helps reduce clothing waste.',
              },
            ].map((item) => (
              <div key={item.title} className="card-boutique card-hover p-5 text-center sm:p-6">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-cream text-sage-dark">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Sustainable Fashion / Our Story */}
      <section className="border-y border-charcoal/10 bg-white/80 py-10 sm:py-14">
        <div className="grid w-full grid-cols-1 items-center gap-8 px-4 md:grid-cols-2 md:px-8 lg:px-12">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-charcoal/10 bg-beige">
            <img
              src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80"
              alt="Curated boutique clothing rack"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
              Sustainable Fashion &amp; Our Story
            </p>
            <h2 className="font-serif text-3xl font-bold text-charcoal">
              Thoughtful Curated Style
            </h2>
            <p className="text-sm leading-relaxed text-charcoal/80">
              {settings?.aboutIntro}
            </p>
            <p className="text-sm leading-relaxed text-charcoal/80">
              {settings?.aboutSustainability}
            </p>
            <Link to="/about" className="btn-secondary inline-flex px-6 py-2.5 text-xs">
              Read Our Story <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 13. Fashion Journal */}
      {posts.length > 0 && (
        <section className="w-full px-4 py-10 md:px-8 md:py-12 lg:px-12">
          <div className="mb-6 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
                Tips &amp; Guides
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
                Fashion Journal
              </h2>
            </div>
            <Link
              to="/journal"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal hover:text-sage-dark"
            >
              Read All Articles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {posts.map((post) => (
              <Link
                key={post._id}
                to={`/journal/${post.slug}`}
                className="card-boutique flex flex-col overflow-hidden transition-colors hover:border-charcoal/25"
              >
                {post.coverImage?.url ? (
                  <div className="aspect-[16/10] w-full overflow-hidden bg-beige/40">
                    <img
                      src={resolveImageUrl(post.coverImage.url)}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center bg-beige/50 text-sage-dark">
                    <BookOpen className="h-8 w-8" />
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-dark">
                      {post.category}
                    </span>
                    <h3 className="mt-1 font-serif text-base font-bold text-charcoal">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-charcoal/75">
                      {post.excerpt}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-charcoal">
                    Read Article <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 14. Customer Reviews (Genuine Moderated Reviews Only) */}
      <section className="border-y border-charcoal/10 bg-white/70 py-10 sm:py-14">
        <div className="w-full px-4 md:px-8 lg:px-12">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
              Verified Moderation
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
              Customer Reviews
            </h2>
          </div>

          {reviews.length === 0 ? (
            <div className="card-boutique mb-8 p-8 text-center text-sm text-charcoal/70">
              No approved customer reviews yet. Signed-in shoppers can share a review below for store approval.
            </div>
          ) : (
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="card-boutique space-y-2 p-5">
                  <div className="flex items-center gap-1 text-sage-dark">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {rev.title && (
                    <h3 className="font-serif text-base font-semibold text-charcoal">
                      {rev.title}
                    </h3>
                  )}
                  <p className="text-xs leading-relaxed text-charcoal/80">{rev.comment}</p>
                  <p className="pt-1 text-[11px] font-semibold text-charcoal/65">
                    {rev.customerName}
                  </p>
                </div>
              ))}
            </div>
          )}

          {isAuthenticated ? (
            <form
              onSubmit={handleReviewSubmit}
              className="card-boutique mx-auto max-w-2xl space-y-4 p-6"
            >
              <h3 className="font-serif text-lg font-bold text-charcoal">
                Write a Customer Review
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Rating</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                    }
                    className="input-boutique"
                  >
                    <option value={5}>5 Stars</option>
                    <option value={4}>4 Stars</option>
                    <option value={3}>3 Stars</option>
                    <option value={2}>2 Stars</option>
                    <option value={1}>1 Star</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Title (Optional)</label>
                  <input
                    type="text"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    placeholder="e.g. Great fit and condition"
                    className="input-boutique"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your honest experience with your order..."
                className="input-boutique"
              />
              <button type="submit" disabled={submittingReview} className="btn-primary text-xs">
                {submittingReview ? 'Submitting...' : 'Submit Review for Approval'}
              </button>
            </form>
          ) : (
            <p className="text-center text-xs text-charcoal/70">
              <Link to="/login" className="font-semibold text-sage-dark underline">
                Sign in
              </Link>{' '}
              to submit a review.
            </p>
          )}
        </div>
      </section>

      {/* 15. FAQ Section */}
      {faqs.length > 0 && (
        <section className="w-full px-4 py-10 md:px-8 md:py-12 lg:px-12">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
              Need Help?
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq._id || idx} className="card-boutique overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-serif text-base font-semibold text-charcoal">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-charcoal/60 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-charcoal/10 px-5 py-3.5 text-sm leading-relaxed text-charcoal/80">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 16. About Us & Contact Us (Last Section above Footer) */}
      <section className="border-t border-charcoal/10 bg-white py-10 sm:py-12">
        <div className="grid w-full grid-cols-1 gap-5 px-4 md:grid-cols-2 md:px-8 lg:px-12">
          <div className="card-boutique flex flex-col justify-between bg-cream p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sage-dark">
                Our Boutique
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal">
                About {settings?.storeName || 'THE MEOW FASHION'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
                {settings?.aboutIntro ||
                  'Discover curated women’s boutique clothing inspected, measured, and priced honestly for everyday style.'}
              </p>
            </div>
            <div className="mt-5">
              <Link to="/about" className="btn-secondary inline-flex px-5 py-2.5 text-xs">
                About Us <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="card-boutique flex flex-col justify-between bg-cream p-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dusty-pink-dark">
                Get in Touch
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal">
                Need Help With Sizing or Orders?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal/75">
                Reach out to our boutique team directly for measurement questions, order tracking, or styling help.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/contact" className="btn-primary inline-flex px-5 py-2.5 text-xs">
                Contact Us <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {settings?.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sage inline-flex px-5 py-2.5 text-xs"
                >
                  Chat on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}

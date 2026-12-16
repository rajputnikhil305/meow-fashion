import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import { useStoreSettings } from '../context/StoreSettingsContext';
import ProductCard from '../components/products/ProductCard';
import QuickViewModal from '../components/products/QuickViewModal';
import PageBackBar from '../components/common/PageBackBar';
import { ProductGridSkeleton } from '../components/common/SkeletonLoaders';
import { SeoHead } from '../components/common/SeoManager';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
const CONDITIONS = ['Like New', 'Excellent', 'Good'];

export default function Shop() {
  const { categories } = useStoreSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [facets, setFacets] = useState({ brands: [], colors: [], sizes: [], conditions: [] });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const currentCategory = searchParams.get('category') || '';
  const currentSize = searchParams.get('size') || '';
  const currentBrand = searchParams.get('brand') || '';
  const currentColor = searchParams.get('color') || '';
  const currentCondition = searchParams.get('condition') || '';
  const currentMinPrice = searchParams.get('minPrice') || '';
  const currentMaxPrice = searchParams.get('maxPrice') || '';
  const currentInStock = searchParams.get('inStock') || '';
  const currentCollection = searchParams.get('collection') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentPage = Number(searchParams.get('page') || 1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const queryStr = searchParams.toString();
    api
      .get(`/products?${queryStr}${queryStr ? '&' : ''}limit=16`)
      .then(({ data }) => {
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { total: 0, page: 1, pages: 1 });
        if (data.facets) setFacets(data.facets);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const FilterPanel = () => (
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between border-b border-charcoal/10 pb-2.5">
        <h3 className="font-serif text-base font-semibold text-charcoal">Filters &amp; Sort</h3>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-xs font-medium text-sage-dark underline hover:text-charcoal"
        >
          Reset All
        </button>
      </div>

      {/* Sort By (moved inside Filter Dashboard Box) */}
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Sort By
        </p>
        <select
          value={currentSort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="input-boutique py-2 text-xs"
        >
          <option value="newest">Newest First</option>
          <option value="popularity">Popularity</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {/* Availability */}
      <div>
        <label className="flex cursor-pointer items-center gap-2 font-medium text-charcoal">
          <input
            type="checkbox"
            checked={currentInStock === 'true'}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="h-4 w-4 rounded border-charcoal/30 accent-sage-dark"
          />
          In Stock Only
        </label>
      </div>

      {/* Category */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Category
        </p>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', '')}
            className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
              !currentCategory
                ? 'bg-charcoal text-white'
                : 'text-charcoal/80 hover:bg-beige/60'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                currentCategory === cat.slug
                  ? 'bg-charcoal text-white'
                  : 'text-charcoal/80 hover:bg-beige/60'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              {typeof cat.productCount === 'number' && (
                <span className={currentCategory === cat.slug ? 'text-white/80' : 'text-charcoal/50'}>
                  ({cat.productCount})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Collection */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Collection / Style
        </p>
        <select
          value={currentCollection}
          onChange={(e) => updateParam('collection', e.target.value)}
          className="input-boutique"
        >
          <option value="">All Collections</option>
          <option value="new-arrivals">New Arrivals</option>
          <option value="best-sellers">Best Sellers</option>
          <option value="best-deals">Best Deals</option>
          <option value="under-499">Under ₹499</option>
          <option value="everyday-casual">Everyday Casual</option>
          <option value="vintage-vibes">Vintage Vibes</option>
          <option value="minimal-chic">Minimal Chic</option>
          <option value="party-ready">Party Ready</option>
          <option value="ethnic-elegance">Ethnic Elegance</option>
          <option value="office-wear">Office Wear</option>
        </select>
      </div>

      {/* Size */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Size
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(facets.sizes?.length > 0 ? facets.sizes : SIZES).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updateParam('size', currentSize === sz ? '' : sz)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                currentSize === sz
                  ? 'border-charcoal bg-charcoal text-white'
                  : 'border-charcoal/15 bg-white text-charcoal hover:border-charcoal'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Condition */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Condition
        </p>
        <div className="space-y-1.5">
          {(facets.conditions?.length > 0 ? facets.conditions : CONDITIONS).map((cond) => (
            <label key={cond} className="flex cursor-pointer items-center gap-2 text-charcoal/85">
              <input
                type="radio"
                name="condition"
                checked={currentCondition === cond}
                onChange={() => updateParam('condition', cond)}
                className="accent-sage-dark"
              />
              {cond}
            </label>
          ))}
          {currentCondition && (
            <button
              type="button"
              onClick={() => updateParam('condition', '')}
              className="text-xs text-sage-dark underline"
            >
              Clear condition
            </button>
          )}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
          Price Range (₹)
        </p>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[
            { label: 'Under ₹499', min: '', max: '499' },
            { label: '₹500 - ₹999', min: '500', max: '999' },
            { label: '₹1,000+', min: '1000', max: '' },
          ].map((preset) => {
            const active =
              currentMinPrice === preset.min && currentMaxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (preset.min) next.set('minPrice', preset.min);
                  else next.delete('minPrice');
                  if (preset.max) next.set('maxPrice', preset.max);
                  else next.delete('maxPrice');
                  next.delete('page');
                  setSearchParams(next);
                }}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-charcoal bg-charcoal text-white'
                    : 'border-charcoal/15 bg-white text-charcoal hover:border-charcoal'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={currentMinPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="input-boutique"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={currentMaxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="input-boutique"
          />
        </div>
      </div>

      {/* Brand */}
      {facets.brands?.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
            Brand
          </p>
          <select
            value={currentBrand}
            onChange={(e) => updateParam('brand', e.target.value)}
            className="input-boutique"
          >
            <option value="">All Brands</option>
            {facets.brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Color */}
      {facets.colors?.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/60">
            Color
          </p>
          <select
            value={currentColor}
            onChange={(e) => updateParam('color', e.target.value)}
            className="input-boutique"
          >
            <option value="">All Colors</option>
            {facets.colors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  const activeCategoryObj = categories.find((c) => c.slug === currentCategory);
  const currentSearchQuery = searchParams.get('search') || '';
  const activeFilterChips = [
    currentCategory && {
      key: 'category',
      label: `Category: ${activeCategoryObj?.name || currentCategory}`,
    },
    currentSearchQuery && {
      key: 'search',
      label: `Search: "${currentSearchQuery}"`,
    },
    currentCollection && {
      key: 'collection',
      label: `Collection: ${currentCollection.replace(/-/g, ' ')}`,
    },
    currentSize && { key: 'size', label: `Size: ${currentSize}` },
    currentCondition && { key: 'condition', label: `Condition: ${currentCondition}` },
    currentBrand && { key: 'brand', label: `Brand: ${currentBrand}` },
    currentColor && { key: 'color', label: `Color: ${currentColor}` },
    (currentMinPrice || currentMaxPrice) && {
      key: 'price',
      label: `Price: ₹${currentMinPrice || 0} - ₹${currentMaxPrice || 'Any'}`,
    },
    currentInStock === 'true' && { key: 'inStock', label: 'In Stock Only' },
  ].filter(Boolean);

  const COLLECTION_TITLES = {
    'new-arrivals': 'New Arrivals',
    'best-sellers': 'Best Sellers',
    'best-deals': 'Best Deals',
    'under-499': 'Under ₹499',
    'everyday-casual': 'Everyday Casual',
    'vintage-vibes': 'Vintage Vibes',
    'minimal-chic': 'Minimal Chic',
    'party-ready': 'Party Ready',
    'ethnic-elegance': 'Ethnic Elegance',
    'office-wear': 'Office Wear',
  };

  const pageHeading = activeCategoryObj
    ? activeCategoryObj.name
    : currentSearchQuery
      ? `Search: "${currentSearchQuery}"`
      : COLLECTION_TITLES[currentCollection] || 'Shop All';

  const shopSeoTitle = `${pageHeading} | THE MEOW FASHION – WOMEN'S BOUTIQUE`;
  const shopSeoDesc = currentCategory
    ? `Shop curated ${activeCategoryObj?.name || currentCategory} at THE MEOW FASHION. Inspected women's boutique clothing with exact measurements.`
    : currentSearchQuery
      ? `Search results for "${currentSearchQuery}" at THE MEOW FASHION women's boutique.`
      : "Shop curated women's boutique clothing—dresses, tops, kurtis, denim, skirts, and co-ord sets at THE MEOW FASHION.";
  const shopCanonical = currentCategory
    ? `/shop?category=${encodeURIComponent(currentCategory)}`
    : currentCollection
      ? `/shop?collection=${encodeURIComponent(currentCollection)}`
      : '/shop';

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <SeoHead
        title={shopSeoTitle}
        description={shopSeoDesc}
        canonicalPath={shopCanonical}
        noIndex={Boolean(currentSearchQuery)}
      />
      {/* Compact Back Navigation + Current Page Only */}
      <PageBackBar
        title={pageHeading}
        badge={`(${pagination.total || 0} items)`}
        right={
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-3 py-1.5 text-xs font-medium text-charcoal xl:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters &amp; Sort
          </button>
        }
      />

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        {/* Desktop Fixed-Sticky Filter Sidebar (>= 1280px, scrollable by mouse/touchpad, no visible scrollbar) */}
        <aside className="hidden xl:sticky xl:top-[96px] xl:block xl:w-64 xl:shrink-0">
          <div className="no-scrollbar max-h-[calc(100vh-108px)] overflow-y-auto rounded-lg border border-charcoal/10 bg-white p-4 shadow-sm">
            <FilterPanel />
          </div>
        </aside>

        {/* Middle Product Grid (Scrolls smoothly down to Footer via page right-side scrollbar) */}
        <div className="min-w-0 flex-1">
          {activeFilterChips.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-charcoal/10 bg-white px-3 py-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/55">
                Active:
              </span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    if (chip.key === 'price') {
                      const next = new URLSearchParams(searchParams);
                      next.delete('minPrice');
                      next.delete('maxPrice');
                      next.delete('page');
                      setSearchParams(next);
                    } else {
                      updateParam(chip.key, '');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-charcoal/15 bg-cream px-2 py-0.5 text-xs font-medium text-charcoal hover:border-charcoal"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3 text-charcoal/60" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="ml-auto text-xs font-medium text-sage-dark underline hover:text-charcoal"
              >
                Clear All
              </button>
            </div>
          )}

          {loading ? (
            <ProductGridSkeleton
              count={8}
              gridClass="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4 xl:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]"
            />
          ) : products.length === 0 ? (
            <div className="card-boutique p-12 text-center">
              <h3 className="font-serif text-2xl font-semibold text-charcoal">
                No matching finds
              </h3>
              <p className="mt-2 text-sm text-charcoal/70">
                Try clearing a filter or searching with another keyword.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn-primary mt-6"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4 xl:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>

              {pagination.pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => updateParam('page', String(currentPage - 1))}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Previous
                  </button>
                  <span className="px-3 text-sm text-charcoal/75">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= pagination.pages}
                    onClick={() => updateParam('page', String(currentPage + 1))}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Filters Modal (< 1280px) */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-[999] flex bg-charcoal/45 backdrop-blur-sm xl:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="no-scrollbar ml-auto h-dvh w-80 max-w-full overflow-y-auto bg-cream p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-md bg-white p-2 text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}

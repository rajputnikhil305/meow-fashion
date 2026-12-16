import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_NAME = "THE MEOW FASHION – WOMEN'S BOUTIQUE";
const DEFAULT_ORIGIN = 'https://themeowfashion.vercel.app';
const DEFAULT_IMAGE = '/banners/winter-campaign.jpg';
const DEFAULT_DESCRIPTION =
  "Discover Your Style. Love Every Find. Shop curated women's boutique dresses, tops, kurtis, co-ord sets, denim, and handpicked styles at affordable prices.";

const getSiteOrigin = () => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    if (window.location.hostname === 'localhost') {
      return DEFAULT_ORIGIN;
    }
    return window.location.origin;
  }
  return DEFAULT_ORIGIN;
};

const toAbsoluteUrl = (urlOrPath) => {
  const origin = getSiteOrigin();
  if (!urlOrPath) return `${origin}${DEFAULT_IMAGE}`;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return `${origin}${urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`}`;
};

const upsertMeta = (attrKey, attrVal, content) => {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrKey}="${attrVal}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrKey, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertCanonical = (href) => {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

const upsertJsonLd = (data) => {
  if (typeof document === 'undefined') return;
  const id = 'tmf-seo-jsonld';
  let script = document.getElementById(id);
  if (!data) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
};

const isAdminPath = (pathname) =>
  pathname === '/kriti/admin' ||
  pathname.startsWith('/kriti/admin/') ||
  pathname === '/admin' ||
  pathname.startsWith('/admin/');

const isPrivateCustomerPath = (pathname) =>
  pathname === '/login' ||
  pathname === '/register' ||
  pathname === '/forgot-password' ||
  pathname.startsWith('/reset-password') ||
  pathname === '/profile' ||
  pathname === '/account' ||
  pathname === '/orders' ||
  pathname === '/checkout' ||
  pathname.startsWith('/order-success') ||
  pathname === '/cart' ||
  pathname === '/wishlist';

const STATIC_ROUTE_SEO = {
  '/': {
    title: `${SITE_NAME} | Curated Women's Clothing Online`,
    description: DEFAULT_DESCRIPTION,
    keywords:
      "THE MEOW FASHION, women's boutique, curated women's clothing, dresses, kurtis, co-ord sets, tops, Indian fashion boutique",
    jsonLd: (origin) => [
      {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: SITE_NAME,
        url: origin,
        logo: `${origin}/assets/meow-fashion-logo.png`,
        image: `${origin}${DEFAULT_IMAGE}`,
        description: DEFAULT_DESCRIPTION,
        priceRange: '₹249 - ₹2999',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: origin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/shop?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  },
  '/shop': {
    title: `Shop Women's Boutique Collection | ${SITE_NAME}`,
    description:
      "Browse all handpicked women's dresses, tops, kurtis, skirts, denim, and co-ord sets with verified measurements and transparent pricing.",
    keywords: "shop women's boutique, dresses, tops, kurtis, skirts, trousers, co-ord sets",
  },
  '/about': {
    title: `About Our Boutique | ${SITE_NAME}`,
    description:
      'Learn about THE MEOW FASHION: our story, garment inspection standards, sustainable curation, and affordable women’s fashion.',
    keywords: 'about THE MEOW FASHION, sustainable boutique, curated women fashion India',
  },
  '/contact': {
    title: `Contact Us | ${SITE_NAME}`,
    description:
      'Reach THE MEOW FASHION for sizing questions, order inquiries, or styling support.',
    keywords: 'contact THE MEOW FASHION, boutique support, WhatsApp order help',
  },
  '/journal': {
    title: `Fashion Journal & Styling Guides | ${SITE_NAME}`,
    description:
      'Read styling guides, capsule wardrobe tips, and garment care articles from THE MEOW FASHION.',
    keywords: 'women fashion journal, styling tips, capsule wardrobe, garment care',
  },
  '/privacy-policy': {
    title: `Privacy Policy | ${SITE_NAME}`,
    description: 'Read how THE MEOW FASHION protects customer privacy and order information.',
  },
  '/terms-and-conditions': {
    title: `Terms & Conditions | ${SITE_NAME}`,
    description: 'Terms and conditions for shopping with THE MEOW FASHION.',
  },
};

export function applySeo({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = '',
  image = DEFAULT_IMAGE,
  canonicalPath = '/',
  type = 'website',
  jsonLd = null,
  noIndex = false,
  strictPrivate = false,
}) {
  if (typeof document === 'undefined') return;

  if (strictPrivate) {
    document.title = title || 'Restricted Portal | THE MEOW FASHION';
    upsertMeta('name', 'robots', 'noindex, nofollow, noarchive, nosnippet');
    upsertMeta('name', 'googlebot', 'noindex, nofollow');
    upsertMeta('name', 'description', '');
    upsertMeta('name', 'keywords', '');
    upsertMeta('property', 'og:title', '');
    upsertMeta('property', 'og:description', '');
    upsertMeta('property', 'og:image', '');
    upsertMeta('property', 'og:url', '');
    upsertMeta('property', 'og:type', '');
    upsertMeta('name', 'twitter:card', '');
    upsertMeta('name', 'twitter:title', '');
    upsertMeta('name', 'twitter:description', '');
    upsertMeta('name', 'twitter:image', '');
    upsertCanonical('');
    upsertJsonLd(null);
    return;
  }

  const origin = getSiteOrigin();
  const canonicalUrl = canonicalPath
    ? `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
    : '';
  const absImage = toAbsoluteUrl(image);

  document.title = title || SITE_NAME;
  upsertMeta(
    'name',
    'robots',
    noIndex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'
  );
  upsertMeta('name', 'googlebot', noIndex ? 'noindex, follow' : 'index, follow');
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', keywords);

  if (noIndex) {
    upsertCanonical('');
    upsertMeta('property', 'og:title', '');
    upsertMeta('property', 'og:description', '');
    upsertMeta('property', 'og:image', '');
    upsertMeta('property', 'og:url', '');
    upsertMeta('property', 'og:type', '');
    upsertMeta('name', 'twitter:card', '');
    upsertMeta('name', 'twitter:title', '');
    upsertMeta('name', 'twitter:description', '');
    upsertMeta('name', 'twitter:image', '');
    upsertJsonLd(null);
    return;
  }

  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:type', type);
  upsertMeta('property', 'og:title', title || SITE_NAME);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:image', absImage);
  upsertMeta('property', 'og:url', canonicalUrl);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title || SITE_NAME);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', absImage);

  upsertJsonLd(jsonLd);
}

export function RouteSeoSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Strictly exclude Admin Portal and all /kriti/admin/* pages from SEO
    if (isAdminPath(pathname)) {
      applySeo({ strictPrivate: true });
      return;
    }

    if (isPrivateCustomerPath(pathname)) {
      const privateTitleMap = {
        '/login': `Sign In | ${SITE_NAME}`,
        '/register': `Create Account | ${SITE_NAME}`,
        '/forgot-password': `Reset Password | ${SITE_NAME}`,
        '/profile': `My Profile | ${SITE_NAME}`,
        '/account': `My Account | ${SITE_NAME}`,
        '/orders': `My Orders | ${SITE_NAME}`,
        '/checkout': `Checkout | ${SITE_NAME}`,
        '/cart': `Shopping Bag | ${SITE_NAME}`,
        '/wishlist': `Saved Wishlist | ${SITE_NAME}`,
      };
      applySeo({
        title: privateTitleMap[pathname] || `Account | ${SITE_NAME}`,
        noIndex: true,
      });
      return;
    }

    // Dynamic routes (/product/:id, /journal/:slug) refine metadata via <SeoHead> once fetched
    if (pathname.startsWith('/product/') || pathname.startsWith('/journal/')) {
      applySeo({
        title: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        canonicalPath: pathname,
      });
      return;
    }

    if (pathname.startsWith('/policies/')) {
      const policyType = pathname.replace('/policies/', '').replace(/-/g, ' ');
      const cap = policyType.charAt(0).toUpperCase() + policyType.slice(1);
      applySeo({
        title: `${cap} Policy | ${SITE_NAME}`,
        description: `${cap} policy and store guidelines for ${SITE_NAME}.`,
        canonicalPath: pathname,
      });
      return;
    }

    const origin = getSiteOrigin();
    const matched = STATIC_ROUTE_SEO[pathname];
    if (matched) {
      applySeo({
        title: matched.title,
        description: matched.description,
        keywords: matched.keywords || '',
        canonicalPath: pathname,
        jsonLd: typeof matched.jsonLd === 'function' ? matched.jsonLd(origin) : null,
      });
      return;
    }

    applySeo({
      title: `Page Not Found | ${SITE_NAME}`,
      noIndex: true,
    });
  }, [pathname]);

  return null;
}

export function SeoHead(props) {
  const { pathname } = useLocation();
  const serializedJsonLd = props.jsonLd ? JSON.stringify(props.jsonLd) : '';

  useEffect(() => {
    if (isAdminPath(pathname)) return;
    applySeo({
      ...props,
      canonicalPath: props.canonicalPath ?? pathname,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pathname,
    props.title,
    props.description,
    props.keywords,
    props.image,
    props.canonicalPath,
    props.type,
    props.noIndex,
    serializedJsonLd,
  ]);

  return null;
}

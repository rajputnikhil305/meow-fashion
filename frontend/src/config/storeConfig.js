export const DEFAULT_CATEGORIES = [
  {
    _id: 'default-cat-dresses',
    name: 'Dresses',
    slug: 'dresses',
    description: 'Curated midi dresses, wrap silhouettes, and evening styles.',
    image: {
      url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-tops',
    name: 'Tops & T-shirts',
    slug: 'tops-t-shirts',
    description: 'Curated blouses, crisp cotton shirts, and everyday tops.',
    image: {
      url: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-kurtis',
    name: 'Kurtis & Ethnic Wear',
    slug: 'kurtis-ethnic-wear',
    description: 'Handpicked cotton kurtis and ethnic wear.',
    image: {
      url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-jeans',
    name: 'Jeans & Trousers',
    slug: 'jeans-trousers',
    description: 'Straight-fit denim, relaxed trousers, and everyday bottoms.',
    image: {
      url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-skirts',
    name: 'Skirts',
    slug: 'skirts',
    description: 'Pleated midi skirts and printed summer skirts.',
    image: {
      url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-coords',
    name: 'Co-ord Sets',
    slug: 'co-ord-sets',
    description: 'Matching two-piece sets in seasonal fabrics.',
    image: {
      url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-jackets',
    name: 'Jackets & Outerwear',
    slug: 'jackets-outerwear',
    description: 'Vintage denim jackets, cardigans, and cozy layers.',
    image: {
      url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
    },
  },
  {
    _id: 'default-cat-party',
    name: 'Party Wear',
    slug: 'party-wear',
    description: 'Statement evening dresses and special occasion looks.',
    image: {
      url: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
    },
  },
];

export const STYLE_COLLECTIONS = [
  {
    slug: 'everyday-casual',
    title: 'Everyday Casual',
    subtitle: 'Easy daily outfits',
    image:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
  },
  {
    slug: 'vintage-vibes',
    title: 'Vintage Vibes',
    subtitle: 'Retro & classic cuts',
    image:
      'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=600&q=80',
  },
  {
    slug: 'minimal-chic',
    title: 'Minimal Chic',
    subtitle: 'Clean neutral tones',
    image:
      'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=600&q=80',
  },
  {
    slug: 'party-ready',
    title: 'Party Ready',
    subtitle: 'Evening & festive wear',
    image:
      'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=600&q=80',
  },
  {
    slug: 'ethnic-elegance',
    title: 'Ethnic Elegance',
    subtitle: 'Kurtis & handloom',
    image:
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
  },
  {
    slug: 'office-wear',
    title: 'Office Wear',
    subtitle: 'Structured workwear',
    image:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
  },
];

export const DEFAULT_STORE_CONFIG = {
  storeName: 'THE MEOW FASHION',
  storeSubtitle: "WOMEN'S BOUTIQUE",
  tagline: 'Discover Your Style. Love Every Find.',
  storeLogo: '/assets/meow-fashion-logo.png',
  storeDescription:
    'A curated women’s boutique offering handpicked clothing inspected, measured, and priced thoughtfully.',
  announcementText:
    'Curated Boutique Finds • Limited One-of-a-Kind Pieces • Free Shipping Over ₹999',
  announcementEnabled: true,
  couponPromoText: '',
  couponPromoEnabled: false,
  heroAutoplayMs: 3500,
  heroSlides: [
    {
      accentLabel: 'WINTER STYLE FESTIVAL',
      headline: 'WINTER STYLE FESTIVAL',
      supportingText:
        'Curated winter coats, knit sweaters & suede jackets handpicked for the season.',
      ctaText: 'Shop Now',
      ctaLink: '/shop?collection=best-deals',
      desktopImage: '/banners/winter-campaign.jpg',
      mobileImage: '/banners/winter-campaign.jpg',
      sortOrder: 1,
      isActive: true,
    },
    {
      accentLabel: 'NEW ARRIVALS • HANDPICKED',
      headline: 'THE NEW SEASON EDIT',
      supportingText:
        'Fresh curated dresses & co-ords thoughtfully selected for effortless elegance.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop?collection=new-arrivals',
      desktopImage: '/banners/new-season-campaign.jpg',
      mobileImage: '/banners/new-season-campaign.jpg',
      sortOrder: 2,
      isActive: true,
    },
    {
      accentLabel: 'EVERYDAY FASHION',
      headline: 'TRENDING BOUTIQUE ESSENTIALS',
      supportingText:
        'Starting at ₹299 • Handpicked everyday tops, classic denim & chic dresses.',
      ctaText: 'Shop Essentials',
      ctaLink: '/shop?collection=under-499',
      desktopImage: '/banners/deals-campaign.jpg',
      mobileImage: '/banners/deals-campaign.jpg',
      sortOrder: 3,
      isActive: true,
    },
  ],
  campaignPoster: {
    heading: 'MEET YOUR NEW FAVORITE CLOSET.',
    supportingCopy: 'Beautiful finds. Affordable prices. A little more love for every outfit.',
    ctaText: 'EXPLORE THE COLLECTION',
    ctaLink: '/shop',
    imageUrl: '',
    isActive: true,
  },
  ownerName: '',
  contactEmail: '',
  contactPhone: '',
  businessAddress: '',
  instagramUrl: '',
  facebookUrl: '',
  whatsappNumber: '',
  shippingCharge: 31,
  freeShippingThreshold: 999,
};

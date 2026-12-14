const mongoose = require('mongoose');

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const heroSlideSchema = new mongoose.Schema(
  {
    headline: { type: String, required: true, trim: true, maxlength: 140 },
    supportingText: { type: String, trim: true, maxlength: 300, default: '' },
    ctaText: { type: String, trim: true, maxlength: 50, default: 'SHOP NOW' },
    ctaLink: { type: String, trim: true, maxlength: 200, default: '/shop' },
    desktopImage: { type: String, required: true, trim: true },
    mobileImage: { type: String, trim: true, default: '' },
    accentLabel: { type: String, trim: true, maxlength: 60, default: '' },
    sortOrder: { type: Number, default: 1, min: 1 },
    ctaOnly: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const DEFAULT_HERO_SLIDES = [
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
    ctaOnly: false,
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
    ctaOnly: false,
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
    ctaOnly: false,
    isActive: true,
  },
];

const DEFAULT_FAQS = [
  {
    question: 'What makes THE MEOW FASHION curated boutique special?',
    answer:
      'We offer handpicked, exclusive boutique garments that are cleaned, inspected, and priced thoughtfully, giving timeless fashion pieces a refined wardrobe showcase.',
  },
  {
    question: 'What condition are your clothes in?',
    answer:
      'Every piece is graded honestly as Like New, Excellent, or Good. Any visible signs of wear or minor notes are listed directly on the product page.',
  },
  {
    question: 'How do I select my size?',
    answer:
      'In addition to standard sizing (XS to XXL), each listing includes flat-lay garment measurements so you can compare against an outfit you already own.',
  },
  {
    question: 'How can I place an order?',
    answer:
      'Add your chosen items to your shopping bag, proceed to checkout, fill in your delivery address and payment preference, and tap PLACE ORDER ON WHATSAPP to send your saved order.',
  },
  {
    question: 'How does WhatsApp order confirmation work?',
    answer:
      'Clicking Place Order on WhatsApp saves your order with status Pending WhatsApp Confirmation and opens WhatsApp with your order details pre-filled. Once you press Send, our store owner confirms availability and replies with next steps.',
  },
  {
    question: 'What payment methods are available?',
    answer:
      'You can select Cash on Delivery (subject to store approval) or UPI / Bank Transfer, where the store owner shares payment details on WhatsApp and verifies receipt manually.',
  },
  {
    question: 'What is your return policy?',
    answer:
      'Because curated boutique pieces are unique and often one-of-a-kind, returns are accepted within 48 hours of delivery only if an item arrives damaged or significantly different from its description.',
  },
];

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    storeName: { type: String, default: 'THE MEOW FASHION', trim: true },
    storeSubtitle: { type: String, default: "WOMEN'S BOUTIQUE", trim: true },
    tagline: { type: String, default: 'Discover Your Style. Love Every Find.', trim: true },
    storeLogo: { type: String, default: '/assets/meow-fashion-logo.png', trim: true },
    storeDescription: {
      type: String,
      default:
        'A curated women’s boutique offering handpicked clothing inspected, measured, and priced thoughtfully.',
      trim: true,
    },
    announcementText: {
      type: String,
      default:
        'Curated Boutique Finds • Limited One-of-a-Kind Pieces • Free Shipping Over ₹999',
      trim: true,
    },
    announcementEnabled: { type: Boolean, default: true },
    couponPromoText: {
      type: String,
      default: '',
      trim: true,
    },
    couponPromoEnabled: { type: Boolean, default: false },

    // Hero Slider & Campaign Poster (Admin Editable)
    heroSlides: {
      type: [heroSlideSchema],
      default: DEFAULT_HERO_SLIDES,
    },
    heroAutoplayMs: { type: Number, default: 3500, min: 2500, max: 15000 },
    campaignPoster: {
      heading: { type: String, default: 'MEET YOUR NEW FAVORITE CLOSET.', trim: true },
      supportingCopy: {
        type: String,
        default: 'Beautiful finds. Affordable prices. A little more love for every outfit.',
        trim: true,
      },
      ctaText: { type: String, default: 'EXPLORE THE COLLECTION', trim: true },
      ctaLink: { type: String, default: '/shop', trim: true },
      imageUrl: { type: String, default: '', trim: true },
      isActive: { type: Boolean, default: true },
    },

    // Owner & Business Information (kept empty by default so unconfigured fields stay hidden)
    ownerName: { type: String, default: '', trim: true },
    contactEmail: { type: String, default: '', trim: true },
    contactPhone: { type: String, default: '', trim: true },
    businessAddress: { type: String, default: '', trim: true },
    instagramUrl: { type: String, default: '', trim: true },
    facebookUrl: { type: String, default: '', trim: true },
    whatsappNumber: { type: String, default: '', trim: true },

    shippingCharge: { type: Number, default: 31, min: 0 },
    shippingChargeCustomized: { type: Boolean, default: false },
    freeShippingThreshold: { type: Number, default: 999, min: 0 },

    aboutIntro: {
      type: String,
      default:
        'THE MEOW FASHION - WOMEN’S BOUTIQUE offers curated women’s clothing at affordable prices. Every garment is cleaned, steamed, inspected for quality, and listed with flat-lay measurements.',
    },
    aboutMission: {
      type: String,
      default:
        'Our goal is to make handpicked boutique fashion straightforward and reliable, with honest condition notes and clear pricing.',
    },
    aboutSustainability: {
      type: String,
      default:
        'Choosing curated boutique clothing extends garment lifespans, reduces textile waste, and keeps wearable pieces in circulation.',
    },
    aboutOwnerStory: {
      type: String,
      default:
        'Update this section from Admin -> Store Settings to share your personal boutique story with shoppers.',
    },

    shippingPolicy: {
      type: String,
      default:
        'Orders are packed and dispatched within 24-48 business hours after WhatsApp confirmation. Standard delivery takes 3-6 business days across India.',
    },
    returnPolicy: {
      type: String,
      default:
        'Because curated boutique pieces are unique and often one-of-a-kind, we provide exact garment measurements and condition notes on every listing. Returns are accepted within 48 hours of delivery only if an item arrives damaged or significantly different from its description.',
    },
    privacyPolicy: {
      type: String,
      default:
        'We respect your privacy and collect only the details necessary to process orders, manage your account, and respond to your inquiries. We never sell customer data.',
    },
    termsAndConditions: {
      type: String,
      default:
        'All curated boutique garments are sold with transparent condition grading (Like New, Excellent, Good) and measurements. Orders are confirmed manually through WhatsApp based on live availability.',
    },
    faqs: {
      type: [faqSchema],
      default: DEFAULT_FAQS,
    },
  },
  { timestamps: true }
);

storeSettingsSchema.statics.getSingleton = async function () {
  let settings = await this.findOne({ key: 'default' });
  const envWa = (process.env.WHATSAPP_BUSINESS_NUMBER || '').trim();
  if (!settings) {
    settings = await this.create({
      key: 'default',
      ...(envWa ? { whatsappNumber: envWa } : {}),
    });
  } else {
    let changed = false;
    if (!settings.whatsappNumber && envWa) {
      settings.whatsappNumber = envWa;
      changed = true;
    }
    if (
      settings.announcementText ===
        'Curated Pre-Loved Finds • Limited One-of-a-Kind Pieces • Get 10% to 20% Off with Boutique Coupons at Checkout • Free Shipping Over ₹999' ||
      settings.announcementText ===
        'Curated Pre-Loved Finds • Limited One-of-a-Kind Pieces • Free Shipping Over ₹999'
    ) {
      settings.announcementText =
        'Curated Boutique Finds • Limited One-of-a-Kind Pieces • Free Shipping Over ₹999';
      changed = true;
    }
    if (
      settings.couponPromoText ===
      'Use boutique coupons at checkout for 10%–20% OFF on eligible finds'
    ) {
      settings.couponPromoText = '';
      settings.couponPromoEnabled = false;
      changed = true;
    }
    if (!settings.shippingChargeCustomized && settings.shippingCharge === 79) {
      settings.shippingCharge = 31;
      changed = true;
    }
    if (!settings.storeLogo || settings.storeLogo === '/assets/meow-fashion-logo.jpeg') {
      settings.storeLogo = '/assets/meow-fashion-logo.png';
      changed = true;
    }
    const usesLegacyDefaultSlides =
      !settings.heroSlides ||
      settings.heroSlides.length === 0 ||
      settings.heroSlides.every(
        (slide) =>
          String(slide.desktopImage || '').includes('photo-1529139574466-a303027c1d8b') ||
          String(slide.desktopImage || '').includes('photo-1490481651871-ab68de25d43d') ||
          String(slide.desktopImage || '').includes('photo-1469334031218-e382a71b716b') ||
          String(slide.desktopImage || '').includes('/banners/banner-winter-haul.jpg') ||
          String(slide.desktopImage || '').includes('/banners/banner-festive-ethnic.jpg') ||
          String(slide.desktopImage || '').includes('/banners/banner-trend-bazaar.jpg')
      );
    if (usesLegacyDefaultSlides) {
      settings.heroSlides = DEFAULT_HERO_SLIDES;
      settings.heroAutoplayMs = 3500;
      changed = true;
    } else {
      for (const slide of settings.heroSlides) {
        if (
          slide.desktopImage === '/banners/winter-campaign.jpg' &&
          (String(slide.accentLabel || '').includes('40%') ||
            String(slide.supportingText || '').includes('40%'))
        ) {
          slide.accentLabel = 'WINTER STYLE FESTIVAL';
          slide.supportingText =
            'Curated winter coats, knit sweaters & suede jackets handpicked for the season.';
          slide.ctaText = slide.ctaText || 'Shop Now';
          changed = true;
        }
      }
    }
    if (!settings.campaignPoster || !settings.campaignPoster.heading) {
      settings.campaignPoster = {
        heading: 'MEET YOUR NEW FAVORITE CLOSET.',
        supportingCopy: 'Beautiful finds. Affordable prices. A little more love for every outfit.',
        ctaText: 'EXPLORE THE COLLECTION',
        ctaLink: '/shop',
        imageUrl: '',
        isActive: true,
      };
      changed = true;
    }
    if (!settings.faqs || settings.faqs.length < 5) {
      settings.faqs = DEFAULT_FAQS;
      changed = true;
    }
    if (changed) await settings.save();
  }
  return settings;
};

module.exports = mongoose.model('StoreSettings', storeSettingsSchema);

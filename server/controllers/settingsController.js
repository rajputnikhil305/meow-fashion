const StoreSettings = require('../models/StoreSettings');
const Newsletter = require('../models/Newsletter');
const ContactMessage = require('../models/ContactMessage');
const { cleanString, isSafeUrl } = require('../utils/sanitize');
const { getCache, setCache, invalidateCachePrefix } = require('../utils/memoryCache');

exports.getPublicSettings = async (req, res, next) => {
  try {
    const cached = getCache('settings:public');
    if (cached) {
      return res.json(cached);
    }
    const settings = await StoreSettings.getSingleton();
    const body = { settings: settings.toObject ? settings.toObject() : settings };
    setCache('settings:public', body, 20000);
    res.json(body);
  } catch (err) {
    next(err);
  }
};

const normalizeExternalUrl = (value = '', fieldName = '') => {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).trim();
    if (fieldName === 'instagramUrl' && handle) return `https://instagram.com/${handle}`;
    if (fieldName === 'facebookUrl' && handle) return `https://facebook.com/${handle}`;
  }
  // Auto-prepend https:// when admin enters domain links like instagram.com/handle
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  if (/^[a-z0-9._-]+$/i.test(trimmed)) {
    if (fieldName === 'instagramUrl') return `https://instagram.com/${trimmed}`;
    if (fieldName === 'facebookUrl') return `https://facebook.com/${trimmed}`;
  }
  return trimmed;
};

exports.updateSettings = async (req, res, next) => {
  try {
    await StoreSettings.getSingleton();
    const updates = {};

    const textFields = [
      'storeName',
      'storeSubtitle',
      'tagline',
      'storeDescription',
      'announcementText',
      'couponPromoText',
      'ownerName',
      'contactEmail',
      'contactPhone',
      'businessAddress',
      'whatsappNumber',
      'aboutIntro',
      'aboutMission',
      'aboutSustainability',
      'aboutOwnerStory',
      'shippingPolicy',
      'returnPolicy',
      'privacyPolicy',
      'termsAndConditions',
    ];

    for (const field of textFields) {
      if (req.body[field] !== undefined && req.body[field] !== null) {
        updates[field] = cleanString(String(req.body[field]), { maxLength: 5000 });
      }
    }

    if (req.body.storeLogo !== undefined) {
      const logo = normalizeExternalUrl(req.body.storeLogo);
      if (!logo || isSafeUrl(logo)) {
        updates.storeLogo = logo || '/assets/meow-fashion-logo.jpeg';
      }
    }

    for (const urlField of ['instagramUrl', 'facebookUrl']) {
      if (req.body[urlField] !== undefined) {
        const val =
          req.body[urlField] === null ? '' : normalizeExternalUrl(req.body[urlField], urlField);
        if (!val || isSafeUrl(val)) {
          updates[urlField] = val;
        } else {
          return res.status(400).json({ message: `Invalid URL provided for ${urlField}.` });
        }
      }
    }

    if (req.body.announcementEnabled !== undefined) {
      updates.announcementEnabled = Boolean(req.body.announcementEnabled);
    }
    if (req.body.couponPromoEnabled !== undefined) {
      updates.couponPromoEnabled = Boolean(req.body.couponPromoEnabled);
    }
    if (req.body.shippingCharge !== undefined) {
      const parsedShipping = Number(req.body.shippingCharge);
      updates.shippingCharge = Number.isFinite(parsedShipping) ? Math.max(0, parsedShipping) : 31;
      updates.shippingChargeCustomized = true;
    }
    if (req.body.freeShippingThreshold !== undefined) {
      const parsedThreshold = Number(req.body.freeShippingThreshold);
      updates.freeShippingThreshold = Number.isFinite(parsedThreshold) ? Math.max(0, parsedThreshold) : 999;
    }
    if (req.body.heroAutoplayMs !== undefined) {
      const parsedMs = Number(req.body.heroAutoplayMs);
      updates.heroAutoplayMs = Number.isFinite(parsedMs)
        ? Math.min(15000, Math.max(2500, parsedMs))
        : 5500;
    }
    if (Array.isArray(req.body.heroSlides)) {
      const slides = req.body.heroSlides
        .filter((s) => s && s.headline && isSafeUrl(s.desktopImage))
        .map((s, index) => ({
          accentLabel: cleanString(s.accentLabel || '', { maxLength: 60, allowNewlines: false }),
          headline: cleanString(s.headline, { maxLength: 140, allowNewlines: false }),
          supportingText: cleanString(s.supportingText || '', { maxLength: 300 }),
          ctaText: cleanString(s.ctaText || 'SHOP NOW', { maxLength: 50, allowNewlines: false }),
          ctaLink: isSafeUrl(s.ctaLink) ? String(s.ctaLink).trim() : '/shop',
          desktopImage: String(s.desktopImage).trim(),
          mobileImage:
            s.mobileImage && isSafeUrl(s.mobileImage)
              ? String(s.mobileImage).trim()
              : String(s.desktopImage).trim(),
          sortOrder: Number.isFinite(Number(s.sortOrder))
            ? Math.max(1, parseInt(s.sortOrder, 10))
            : index + 1,
          ctaOnly: Boolean(s.ctaOnly),
          isActive: s.isActive !== undefined ? Boolean(s.isActive) : true,
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (slides.length > 0) {
        updates.heroSlides = slides;
      }
    }
    if (req.body.campaignPoster && typeof req.body.campaignPoster === 'object') {
      const cp = req.body.campaignPoster;
      updates.campaignPoster = {
        heading: cleanString(cp.heading || 'MEET YOUR NEW FAVORITE CLOSET.', {
          maxLength: 140,
          allowNewlines: false,
        }),
        supportingCopy: cleanString(cp.supportingCopy || '', { maxLength: 300 }),
        ctaText: cleanString(cp.ctaText || 'EXPLORE THE COLLECTION', {
          maxLength: 50,
          allowNewlines: false,
        }),
        ctaLink: isSafeUrl(cp.ctaLink) ? String(cp.ctaLink).trim() : '/shop',
        imageUrl: cp.imageUrl && isSafeUrl(cp.imageUrl) ? String(cp.imageUrl).trim() : '',
        isActive: cp.isActive !== undefined ? Boolean(cp.isActive) : true,
      };
    }
    if (Array.isArray(req.body.faqs)) {
      updates.faqs = req.body.faqs
        .filter((f) => f && f.question && f.answer)
        .map((f) => ({
          question: cleanString(f.question, { maxLength: 300, allowNewlines: false }),
          answer: cleanString(f.answer, { maxLength: 1500 }),
        }));
    }

    const settings = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: updates },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    invalidateCachePrefix('settings:');
    res.json({ settings, message: 'Store settings saved successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.subscribeNewsletter = async (req, res, next) => {
  try {
    const email = cleanString(req.body.email || '', { maxLength: 120, allowNewlines: false }).toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const existing = await Newsletter.findOne({ email });
    if (existing) {
      if (!existing.isSubscribed) {
        existing.isSubscribed = true;
        await existing.save();
      }
      return res.json({ message: 'You are subscribed to THE MEOW FASHION updates!' });
    }

    await Newsletter.create({ email });
    res.status(201).json({ message: 'Welcome! You are now subscribed to new boutique drops.' });
  } catch (err) {
    next(err);
  }
};

exports.getAdminSubscribers = async (req, res, next) => {
  try {
    const subscribers = await Newsletter.find().sort({ createdAt: -1 });
    res.json({ subscribers });
  } catch (err) {
    next(err);
  }
};

exports.submitContactForm = async (req, res, next) => {
  try {
    const name = cleanString(req.body.name || '', { maxLength: 100, allowNewlines: false });
    const email = cleanString(req.body.email || '', { maxLength: 120, allowNewlines: false }).toLowerCase();
    const subject = cleanString(req.body.subject || '', { maxLength: 150, allowNewlines: false });
    const message = cleanString(req.body.message || '', { maxLength: 3000 });

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All contact form fields are required.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const inquiry = await ContactMessage.create({ name, email, subject, message });
    res.status(201).json({
      inquiryId: inquiry._id,
      message: 'Thank you for reaching out! We have received your message and will reply soon.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminContactMessages = async (req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

exports.updateContactMessageStatus = async (req, res, next) => {
  try {
    const msg = await ContactMessage.findById(req.params.id);
    if (!msg) {
      return res.status(404).json({ message: 'Message not found.' });
    }
    if (['New', 'Read', 'Replied', 'Archived'].includes(req.body.status)) {
      msg.status = req.body.status;
    }
    if (req.body.adminNotes !== undefined) {
      msg.adminNotes = cleanString(req.body.adminNotes, { maxLength: 1000 });
    }
    await msg.save();
    res.json({ messageItem: msg, message: 'Inquiry updated.' });
  } catch (err) {
    next(err);
  }
};

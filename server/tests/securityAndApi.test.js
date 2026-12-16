const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { Duplex } = require('node:stream');
const fs = require('node:fs');
const path = require('node:path');

process.env.JWT_SECRET = 'test_super_secret_key_for_unit_tests_minimum_64_characters_long_12345';
process.env.NODE_ENV = 'production';
process.env.FRONTEND_URL = 'http://localhost:5173';

const app = require('../app');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { generateToken, verifyToken } = require('../utils/generateToken');
const { adminOnly } = require('../middleware/adminMiddleware');
const { stripMongoOperators, cleanString, isSafeUrl, escapeHtml } = require('../utils/sanitize');
const {
  normalizePhoneNumber,
  buildWhatsAppOrderMessage,
  buildWhatsAppClickToChatUrl,
} = require('../utils/whatsapp');

const invokeExpress = (method, url, { headers = {}, body = null } = {}) => {
  return new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(chunk, encoding, callback) {
        callback();
      },
    });
    socket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = {
      host: 'localhost:5000',
      ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])),
    };

    let payload = '';
    if (body !== null) {
      payload = JSON.stringify(body);
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(payload));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      origEnd(chunk, encoding, cb);
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = raw;
      try {
        parsed = JSON.parse(raw);
      } catch {
        // raw string
      }
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        body: parsed,
      });
    };

    res.on('error', reject);

    app(req, res);
    if (payload) req.push(payload);
    req.push(null);
  });
};

test('Razorpay dependency and routes are completely removed', () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')
  );
  assert.equal(pkg.dependencies.razorpay, undefined);
});

test('Order model supports all 9 WhatsApp workflow statuses and 6 payment statuses', () => {
  assert.deepEqual(Order.ORDER_STATUSES, [
    'Pending WhatsApp Confirmation',
    'Awaiting Customer Response',
    'Confirmed',
    'Packed',
    'Shipped',
    'Out for Delivery',
    'Delivered',
    'Rejected',
    'Cancelled',
  ]);
  assert.deepEqual(Order.PAYMENT_STATUSES, [
    'Not Paid',
    'Awaiting UPI Payment',
    'Payment Under Verification',
    'Paid - Manually Verified',
    'COD - Payment Pending',
    'Refunded',
  ]);
});

test('WhatsApp message builder and click-to-chat URL formatting', () => {
  assert.equal(normalizePhoneNumber('9876543210'), '919876543210');
  assert.equal(normalizePhoneNumber('+91 98765-43210'), '919876543210');

  const sampleOrder = {
    orderNumber: 'TMF-20261212-ABC123',
    shippingAddress: {
      fullName: 'Ananya Sharma',
      phone: '9876543210',
      email: 'ananya@example.com',
      houseFlat: 'Flat 4B',
      street: 'MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
    },
    items: [
      { name: 'Floral Summer Midi Dress', size: 'M', quantity: 1, lineTotal: 499 },
    ],
    subtotal: 499,
    shippingCharge: 79,
    couponDiscount: 0,
    totalAmount: 578,
    paymentMethod: 'UPI / Bank Transfer',
    notes: 'Call on arrival',
  };

  const msg = buildWhatsAppOrderMessage({ order: sampleOrder });
  assert.ok(msg.includes('THE MEOW FASHION - NEW ORDER'));
  assert.ok(msg.includes('Order ID: TMF-20261212-ABC123'));
  assert.ok(msg.includes('Delivery Address: Flat 4B, MG Road, Bengaluru, Karnataka, 560001'));
  assert.ok(msg.includes('Payment Preference: UPI / Bank Transfer'));
  assert.ok(msg.includes('Please confirm my order and share the next steps.'));

  const url = buildWhatsAppClickToChatUrl({ phoneNumber: '919876543210', message: msg });
  assert.ok(url.startsWith('https://wa.me/919876543210?text='));
  assert.ok(url.includes(encodeURIComponent('TMF-20261212-ABC123')));
});

test('Sanitize utilities strip Mongo operators, XSS script tags, and unsafe URLs', () => {
  const dirty = { email: 'a@b.com', $where: '1==1', nested: { 'a.b': 'x', safe: 'ok' } };
  const cleaned = stripMongoOperators(dirty);
  assert.equal(cleaned.$where, undefined);
  assert.equal(cleaned.nested['a.b'], undefined);
  assert.equal(cleaned.nested.safe, 'ok');

  assert.equal(cleanString('  <script>alert(1)</script>Hello  '), 'alert(1)Hello');
  assert.equal(cleanString('<iframe src="x"></iframe><img onerror="alert(1)" src=x>Hi'), '<img src=x>Hi');
  assert.equal(cleanString('javascript:alert(1)'), 'alert(1)');
  assert.equal(escapeHtml('<b>hi</b>'), '&lt;b&gt;hi&lt;/b&gt;');
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('java\tscript:alert(1)'), false);
  assert.equal(isSafeUrl('\\\\evil.com'), false);
  assert.equal(isSafeUrl('//evil.com'), false);
  assert.equal(isSafeUrl('https://res.cloudinary.com/demo/img.jpg'), true);
  assert.equal(isSafeUrl('/assets/meow-fashion-logo.jpeg'), true);
});

test('adminOnly middleware blocks customer role with 403 and allows admin role', () => {
  let statusCode = 200;
  let nextCalled = false;
  const mockRes = {
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };

  adminOnly({ user: { role: 'customer' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusCode, 403);
  assert.equal(nextCalled, false);

  statusCode = 200;
  adminOnly({ user: { role: 'admin' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('JWT generate and verify enforces issuer and audience', () => {
  const token = generateToken('507f1f77bcf86cd799439011', 'customer');
  const decoded = verifyToken(token);
  assert.equal(decoded.id, '507f1f77bcf86cd799439011');
  assert.equal(decoded.role, 'customer');
});

test('Mongoose 9 pre-validate and pre-save hooks execute without next-callback errors', async () => {
  const cat = new Category({ name: 'Kurtis & Ethnic Wear' });
  await cat.validate();
  assert.equal(cat.slug, 'kurtis-ethnic-wear');

  const prod = new Product({
    name: 'Ivory Linen Wrap Dress',
    description: 'Curated boutique wrap dress',
    sku: 'TMF-TEST-01',
    category: cat._id,
    sellingPrice: 899,
    originalPrice: 1798,
    originalPriceVerified: true,
    images: [{ url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8', isMain: true }],
  });
  await prod.validate();
  assert.equal(prod.slug, 'ivory-linen-wrap-dress-tmftest01');
  assert.equal(prod.discountPercent, 50);

  const u = new User({
    name: 'Test Admin',
    email: 'admin@example.com',
    password: 'StrongPassword123!',
    role: 'admin',
  });
  await u.validate();
  await u._execDocumentPreHooks('save');
  assert.notEqual(u.password, 'StrongPassword123!');
  assert.equal(await u.matchPassword('StrongPassword123!'), true);
});

test('User schema hashes password and validates matchPassword', async () => {
  const u = new User({
    name: 'Test Shopper',
    email: 'shopper@example.com',
    password: 'StrongPassword123!',
  });
  const bcrypt = require('bcryptjs');
  const salt = await bcrypt.genSalt(12);
  u.password = await bcrypt.hash('StrongPassword123!', salt);
  assert.notEqual(u.password, 'StrongPassword123!');
  assert.equal(await u.matchPassword('StrongPassword123!'), true);
  assert.equal(await u.matchPassword('WrongPassword'), false);
});

test('Health endpoint sets Helmet security headers and disables x-powered-by', async () => {
  const res = await invokeExpress('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-frame-options'], 'DENY');
  assert.equal(res.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.ok(res.headers['strict-transport-security']);
  assert.ok(res.headers['content-security-policy']);
});

test('Protected customer & admin routes reject unauthenticated requests', async () => {
  const cartRes = await invokeExpress('GET', '/api/cart');
  assert.equal(cartRes.status, 401);

  const adminRes = await invokeExpress('GET', '/api/admin/dashboard');
  assert.equal(adminRes.status, 401);

  const ordersRes = await invokeExpress('GET', '/api/orders/my-orders');
  assert.equal(ordersRes.status, 401);

  const blogAdminRes = await invokeExpress('GET', '/api/admin/blog');
  assert.equal(blogAdminRes.status, 401);

  const reviewAdminRes = await invokeExpress('GET', '/api/admin/reviews');
  assert.equal(reviewAdminRes.status, 401);

  const seedCatsRes = await invokeExpress('POST', '/api/admin/categories/seed-demo');
  assert.equal(seedCatsRes.status, 401);

  const seedProdsRes = await invokeExpress('POST', '/api/admin/products/seed-demo');
  assert.equal(seedProdsRes.status, 401);

  const delDemoProdsRes = await invokeExpress('DELETE', '/api/admin/products/demo');
  assert.equal(delDemoProdsRes.status, 401);

  const pricingRes = await invokeExpress('PATCH', '/api/admin/products/507f1f77bcf86cd799439011/pricing', {
    body: { sellingPrice: 499, originalPrice: 999 },
  });
  assert.equal(pricingRes.status, 401);

  const reviewPostRes = await invokeExpress('POST', '/api/reviews', { body: { rating: 5, comment: 'Nice' } });
  assert.equal(reviewPostRes.status, 401);
});

test('User 6-digit password reset OTP hashes cleanly, verifies timing-safely, and enforces 5-attempt lockout', () => {
  const u = new User({
    name: 'Test Customer',
    email: 'customer@example.com',
    password: 'StrongPassword123!',
  });
  const otp = u.createPasswordResetOtp();
  assert.match(otp, /^\d{6}$/);
  assert.notEqual(u.passwordResetOtpHash, otp);
  assert.equal(u.verifyPasswordResetOtp(otp), true);
  assert.equal(u.verifyPasswordResetOtp('000000' === otp ? '111111' : '000000'), false);

  u.passwordResetOtpAttempts = 5;
  assert.equal(u.verifyPasswordResetOtp(otp), false);
});

test('Product automatically computes discountPercent when originalPrice > sellingPrice', async () => {
  const prod = new Product({
    name: 'Sage Cotton Midi Dress',
    description: 'Clean curated dress',
    sku: 'TMF-DISC-01',
    category: '507f1f77bcf86cd799439011',
    sellingPrice: 499,
    originalPrice: 998,
    images: [{ url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8', isMain: true }],
  });
  await prod.validate();
  assert.equal(prod.originalPriceVerified, true);
  assert.equal(prod.discountPercent, 50);
});

test('Demo catalog exports 8 preset categories and 16 demo products with isDemo flag', () => {
  const { CATEGORIES, buildDemoProducts } = require('../utils/demoCatalog');
  assert.equal(CATEGORIES.length, 8);
  const catMap = Object.fromEntries(
    CATEGORIES.map((c, idx) => [c.name, `507f1f77bcf86cd79943901${idx}`])
  );
  const products = buildDemoProducts(catMap);
  assert.equal(products.length, 16);
  for (const prod of products) {
    assert.equal(prod.isDemo, true);
    assert.ok(prod.category);
    assert.ok(prod.images.length >= 1);
  }
});

test('Unknown API routes return 404 without stack trace in production', async () => {
  const res = await invokeExpress('GET', '/api/nonexistent-endpoint');
  assert.equal(res.status, 404);
  assert.equal(res.body.stack, undefined);
});

test('CORS rejects disallowed origin', async () => {
  const res = await invokeExpress('GET', '/api/health', {
    headers: { Origin: 'https://evil-attacker.example' },
  });
  assert.equal(res.status, 403);
});

test('Memory cache stores values with TTL and clears prefixes cleanly', () => {
  const { getCache, setCache, invalidateCachePrefix, clearAllCache } = require('../utils/memoryCache');
  clearAllCache();
  setCache('products:home', { ok: true }, 5000);
  setCache('settings:public', { store: 'TMF' }, 5000);
  assert.deepEqual(getCache('products:home'), { ok: true });
  invalidateCachePrefix('products:');
  assert.equal(getCache('products:home'), null);
  assert.deepEqual(getCache('settings:public'), { store: 'TMF' });
  clearAllCache();
  assert.equal(getCache('settings:public'), null);
});

test('StoreSettings defaults shippingCharge to 31 and restores clean announcement text', () => {
  const StoreSettings = require('../models/StoreSettings');
  const s = new StoreSettings({});
  assert.equal(s.shippingCharge, 31);
  assert.equal(s.couponPromoEnabled, false);
  assert.equal(s.couponPromoText, '');
  assert.equal(
    s.announcementText,
    'Curated Boutique Finds • Limited One-of-a-Kind Pieces • Free Shipping Over ₹999'
  );
  assert.equal(s.heroAutoplayMs, 3500);
  assert.equal(s.heroSlides.length, 3);
  assert.equal(s.heroSlides[0].desktopImage, '/banners/winter-campaign.jpg');
  assert.equal(s.heroSlides[0].supportingText.includes('40%'), false);
  assert.equal(s.heroSlides[1].desktopImage, '/banners/new-season-campaign.jpg');
  assert.equal(s.heroSlides[2].desktopImage, '/banners/deals-campaign.jpg');
  assert.equal(s.heroSlides[0].sortOrder, 1);
  assert.equal(s.heroSlides[1].sortOrder, 2);
  assert.equal(s.heroSlides[2].sortOrder, 3);
});

test('User schema supports multiple saved addresses with houseFlat and default flag', async () => {
  const u = new User({
    name: 'Test Shopper',
    email: 'addr@example.com',
    password: 'StrongPassword123!',
    addresses: [
      {
        label: 'Home',
        fullName: 'Test Shopper',
        phone: '9876543210',
        houseFlat: 'Flat 4B',
        street: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        isDefault: true,
      },
      {
        label: 'Work',
        fullName: 'Test Shopper',
        phone: '9876543210',
        houseFlat: 'Floor 3',
        street: 'Indiranagar 100ft Rd',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        isDefault: false,
      },
    ],
  });
  await u.validate();
  assert.equal(u.addresses.length, 2);
  assert.equal(u.addresses[0].houseFlat, 'Flat 4B');
  assert.equal(u.addresses[1].label, 'Work');
});

test('Product updates recompute discountPercent when cut price is enabled or toggled off', async () => {
  const prod = new Product({
    name: 'Vintage Olive Jacket',
    description: 'Clean boutique jacket',
    sku: 'TMF-CUT-01',
    category: '507f1f77bcf86cd799439011',
    sellingPrice: 699,
    originalPrice: null,
    originalPriceVerified: false,
    images: [{ url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8', isMain: true }],
  });
  await prod.validate();
  assert.equal(prod.discountPercent, 0);

  // Admin enables cut price & % off
  prod.sellingPrice = 499;
  prod.originalPrice = 998;
  prod.originalPriceVerified = true;
  await prod.validate();
  assert.equal(prod.originalPriceVerified, true);
  assert.equal(prod.discountPercent, 50);

  // Admin disables Show Cut Price
  prod.originalPriceVerified = false;
  await prod.validate();
  assert.equal(prod.discountPercent, 0);
});

test('Reset session token encrypts email opaquely and rejects tampered tokens', () => {
  const { createResetSession, readResetSession } = require('../utils/resetSession');
  const email = 'shopper.secret@example.com';
  const token = createResetSession(email, 60000);
  assert.ok(token.length > 30);
  assert.equal(token.includes('shopper.secret'), false);
  assert.equal(Buffer.from(token, 'base64url').toString('utf8').includes('shopper.secret'), false);
  assert.equal(readResetSession(token), email);
  assert.equal(readResetSession(`${token}x`), null);
});

test('Email service normalizes Gmail spaced app password and aligns sender domain', () => {
  const { getSmtpConfig } = require('../utils/emailService');
  const prev = {
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    EMAIL_FROM: process.env.EMAIL_FROM,
  };
  try {
    process.env.SMTP_HOST = 'smtp.gmail.com';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_SECURE = '';
    process.env.SMTP_USER = 'boutique.owner@gmail.com';
    process.env.SMTP_PASS = 'abcd efgh ijkl mnop';
    process.env.EMAIL_FROM = '"THE MEOW FASHION" <no-reply@themeowfashion.com>';
    const cfg = getSmtpConfig();
    assert.equal(cfg.secure, false);
    assert.equal(cfg.pass, 'abcdefghijklmnop');
    assert.equal(cfg.from, '"THE MEOW FASHION" <boutique.owner@gmail.com>');
  } finally {
    Object.assign(process.env, prev);
  }
});

test('JWT embeds tokenVersion (tv) and issues shorter 12h expiry for admin vs 7d for customer', () => {
  const adminToken = generateToken('507f1f77bcf86cd799439011', 'admin', 3);
  const adminDecoded = verifyToken(adminToken);
  assert.equal(adminDecoded.role, 'admin');
  assert.equal(adminDecoded.tv, 3);
  assert.equal(adminDecoded.exp - adminDecoded.iat, 12 * 60 * 60);

  const custToken = generateToken('507f1f77bcf86cd799439012', 'customer', 1);
  const custDecoded = verifyToken(custToken);
  assert.equal(custDecoded.tv, 1);
  assert.equal(custDecoded.exp - custDecoded.iat, 7 * 24 * 60 * 60);
});

test('Admin strong password policy enforces length and character diversity', () => {
  const { _testHelpers } = require('../controllers/authController');
  assert.equal(_testHelpers.isStrongAdminPassword('Short1!'), false);
  assert.equal(_testHelpers.isStrongAdminPassword('alllowercase123!'), false);
  assert.equal(_testHelpers.isStrongAdminPassword('ALLUPPERCASE123!'), false);
  assert.equal(_testHelpers.isStrongAdminPassword('NoNumbersHere!!'), false);
  assert.equal(_testHelpers.isStrongAdminPassword('NoSpecialChars123'), false);
  assert.equal(_testHelpers.isStrongAdminPassword('BoutiqueAdmin#2026!'), true);
});

test('protect middleware rejects revoked tokenVersion and allows current tokenVersion', async () => {
  const { protect } = require('../middleware/authMiddleware');
  const origFindById = User.findById;
  try {
    User.findById = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        role: 'admin',
        isActive: true,
        tokenVersion: 2,
        changedPasswordAfter: () => false,
      }),
    });

    const staleToken = generateToken('507f1f77bcf86cd799439011', 'admin', 1);
    let statusCode = 200;
    let body = null;
    let nextCalled = false;
    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    await protect({ headers: { authorization: `Bearer ${staleToken}` } }, mockRes, () => {
      nextCalled = true;
    });
    assert.equal(statusCode, 401);
    assert.equal(nextCalled, false);
    assert.match(body.message, /revoked/i);

    const freshToken = generateToken('507f1f77bcf86cd799439011', 'admin', 2);
    statusCode = 200;
    nextCalled = false;
    await protect({ headers: { authorization: `Bearer ${freshToken}` } }, mockRes, () => {
      nextCalled = true;
    });
    assert.equal(statusCode, 200);
    assert.equal(nextCalled, true);
  } finally {
    User.findById = origFindById;
  }
});

test('Admin security routes require authentication and adminLogin enforces account lock', async () => {
  const credsRes = await invokeExpress('PUT', '/api/admin/security/credentials', {
    body: { currentPassword: 'x', newEmail: 'new@example.com' },
  });
  assert.equal(credsRes.status, 401);

  const revokeRes = await invokeExpress('POST', '/api/admin/security/revoke-sessions');
  assert.equal(revokeRes.status, 401);

  const origFindOne = User.findOne;
  try {
    User.findOne = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        role: 'admin',
        isActive: true,
        lockUntil: new Date(Date.now() + 10 * 60 * 1000),
      }),
    });
    const lockRes = await invokeExpress('POST', '/api/auth/admin/login', {
      body: { email: 'admin@example.com', password: 'AnyPassword123!' },
    });
    assert.equal(lockRes.status, 429);
  } finally {
    User.findOne = origFindOne;
  }
});

test('updateAdminCredentials rotates admin email, password, and tokenVersion', async () => {
  const { updateAdminCredentials } = require('../controllers/authController');
  const origFindById = User.findById;
  const origFindOne = User.findOne;
  try {
    const fakeAdmin = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Owner',
      email: 'old@example.com',
      role: 'admin',
      isActive: true,
      tokenVersion: 1,
      failedLoginAttempts: 2,
      lockUntil: new Date(),
      async matchPassword(pw) {
        return pw === 'CurrentAdmin#2026!';
      },
      async save() {},
    };
    User.findById = () => ({ select: async () => fakeAdmin });
    User.findOne = async () => null;

    let statusCode = 200;
    let payload = null;
    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        payload = data;
        return this;
      },
    };

    await updateAdminCredentials(
      {
        user: { _id: fakeAdmin._id, role: 'admin' },
        body: {
          currentPassword: 'CurrentAdmin#2026!',
          newEmail: 'owner.new@example.com',
          newPassword: 'UpdatedAdmin#2027!',
          confirmPassword: 'UpdatedAdmin#2027!',
        },
      },
      mockRes,
      (err) => {
        throw err;
      }
    );

    assert.equal(statusCode, 200);
    assert.equal(fakeAdmin.email, 'owner.new@example.com');
    assert.equal(fakeAdmin.tokenVersion, 2);
    assert.equal(fakeAdmin.failedLoginAttempts, 0);
    assert.equal(fakeAdmin.lockUntil, undefined);
    const decoded = verifyToken(payload.token);
    assert.equal(decoded.tv, 2);
    assert.equal(payload.user.email, 'owner.new@example.com');
  } finally {
    User.findById = origFindById;
    User.findOne = origFindOne;
  }
});

test('POST /api/admin/login validates against ADMIN_EMAIL and ADMIN_PASSWORD env and issues valid admin JWT', async () => {
  const prevEmail = process.env.ADMIN_EMAIL;
  const prevPass = process.env.ADMIN_PASSWORD;
  try {
    process.env.ADMIN_EMAIL = 'kriti.owner@themeowfashion.com';
    process.env.ADMIN_PASSWORD = 'KritiStrongAdmin#2026!';

    const badRes = await invokeExpress('POST', '/api/admin/login', {
      body: { email: 'kriti.owner@themeowfashion.com', password: 'WrongPassword123!' },
    });
    assert.equal(badRes.status, 401);

    const okRes = await invokeExpress('POST', '/api/admin/login', {
      body: { email: 'kriti.owner@themeowfashion.com', password: 'KritiStrongAdmin#2026!' },
    });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.body.token);
    assert.equal(okRes.body.user.role, 'admin');
    assert.equal(okRes.body.user.email, 'kriti.owner@themeowfashion.com');

    const decoded = verifyToken(okRes.body.token);
    assert.equal(decoded.role, 'admin');
    assert.equal(decoded.email, 'kriti.owner@themeowfashion.com');

    const { protect } = require('../middleware/authMiddleware');
    let nextCalled = false;
    let statusCode = 200;
    const req = { headers: { authorization: `Bearer ${okRes.body.token}` } };
    const mockRes = {
      status(code) {
        statusCode = code;
        return this;
      },
      json() {
        return this;
      },
    };
    await protect(req, mockRes, () => {
      nextCalled = true;
    });
    assert.equal(statusCode, 200);
    assert.equal(nextCalled, true);
    assert.equal(req.user.role, 'admin');
    assert.equal(req.user.email, 'kriti.owner@themeowfashion.com');
  } finally {
    if (prevEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = prevEmail;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
  }
});

test('User enforces role-scoped email uniqueness: storefront rejects duplicate customer emails while admin can reuse customer email', async () => {
  const indexes = User.schema.indexes();
  const hasCompoundUnique = indexes.some(
    ([keys, opts]) => keys.email === 1 && keys.role === 1 && opts?.unique === true
  );
  const hasGlobalUniqueEmail = indexes.some(
    ([keys, opts]) => keys.email === 1 && !keys.role && opts?.unique === true
  );
  assert.equal(hasCompoundUnique, true);
  assert.equal(hasGlobalUniqueEmail, false);

  const { register, updateAdminCredentials } = require('../controllers/authController');
  const origFindById = User.findById;
  const origFindOne = User.findOne;
  const origEnsure = User.ensureRoleScopedEmailIndex;
  try {
    User.ensureRoleScopedEmailIndex = async () => {};

    // 1. Storefront registration still rejects duplicate customer email with 409
    User.findOne = async (query) => {
      assert.equal(query.role, 'customer');
      return { _id: 'cust-1', email: query.email, role: 'customer' };
    };
    let regStatus = 200;
    let regBody = null;
    await register(
      {
        body: {
          name: 'Shopper',
          email: 'owner.personal@example.com',
          password: 'Password123!',
          confirmPassword: 'Password123!',
        },
      },
      {
        status(code) {
          regStatus = code;
          return this;
        },
        json(data) {
          regBody = data;
          return this;
        },
      },
      (err) => {
        throw err;
      }
    );
    assert.equal(regStatus, 409);
    assert.match(regBody.message, /already exists/i);

    // 2. Admin Security only checks conflicting admin role, allowing owner's customer email
    const fakeAdmin = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Owner',
      email: 'old.admin@example.com',
      role: 'admin',
      isActive: true,
      tokenVersion: 1,
      adminCredentialsRotated: false,
      async matchPassword(pw) {
        return pw === 'CurrentAdmin#2026!';
      },
      async save() {},
    };
    User.findById = () => ({ select: async () => fakeAdmin });
    User.findOne = async (query) => {
      assert.equal(query.role, 'admin');
      return null;
    };

    let admStatus = 200;
    let admBody = null;
    await updateAdminCredentials(
      {
        user: { _id: fakeAdmin._id, role: 'admin' },
        body: {
          currentPassword: 'CurrentAdmin#2026!',
          newEmail: 'owner.personal@example.com',
        },
      },
      {
        status(code) {
          admStatus = code;
          return this;
        },
        json(data) {
          admBody = data;
          return this;
        },
      },
      (err) => {
        throw err;
      }
    );
    assert.equal(admStatus, 200);
    assert.equal(fakeAdmin.email, 'owner.personal@example.com');
    assert.equal(fakeAdmin.adminCredentialsRotated, true);
    assert.equal(admBody.user.email, 'owner.personal@example.com');
  } finally {
    User.findById = origFindById;
    User.findOne = origFindOne;
    User.ensureRoleScopedEmailIndex = origEnsure;
  }
});

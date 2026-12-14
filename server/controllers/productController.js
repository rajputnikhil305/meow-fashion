const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Product = require('../models/Product');
const Category = require('../models/Category');
const InventoryLog = require('../models/InventoryLog');
const { cleanString, escapeRegex, isSafeUrl } = require('../utils/sanitize');
const { isCloudinaryConfigured, uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { verifyImageSignatures } = require('../middleware/uploadMiddleware');
const { releaseExpiredReservations } = require('../utils/calculateOrder');
const { seedDemoProducts } = require('../utils/demoCatalog');
const { getCache, setCache, invalidateCachePrefix } = require('../utils/memoryCache');

const enrichLeanProduct = (p) => {
  if (!p) return p;
  const avail = Math.max(0, (p.stock || 0) - (p.reservedStock || 0));
  const threshold = p.lowStockThreshold ?? 1;
  return {
    ...p,
    availableStock: avail,
    stockStatus: avail <= 0 ? 'Out of Stock' : avail <= threshold ? 'Low Stock' : 'In Stock',
  };
};

const saveLocalProductImage = (file) => {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const ext = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
  const filename = `prod-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
  return { url: `/uploads/${filename}`, publicId: '' };
};

exports.getProducts = async (req, res, next) => {
  try {
    const cacheKey = `products:${req.originalUrl}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    await releaseExpiredReservations();
    const {
      category,
      size,
      brand,
      color,
      condition,
      minPrice,
      maxPrice,
      inStock,
      collection,
      search,
      sort = 'newest',
      page = 1,
      limit = 12,
      facets: includeFacets = '1',
    } = req.query;

    const filter = { isActive: true, isDraft: false };

    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({ slug: String(category).toLowerCase(), isActive: true });
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({
            products: [],
            pagination: { total: 0, page: 1, pages: 0, limit: Number(limit) },
            facets: { brands: [], colors: [] },
          });
        }
      }
    }

    if (size) {
      const sizesArr = String(size).split(',').map((s) => s.trim()).filter(Boolean);
      if (sizesArr.length > 0) filter.sizes = { $in: sizesArr };
    }

    if (brand) {
      filter.brand = { $regex: new RegExp(`^${escapeRegex(String(brand).trim())}$`, 'i') };
    }

    if (color) {
      filter.color = { $regex: new RegExp(escapeRegex(String(color).trim()), 'i') };
    }

    if (condition) {
      filter.condition = String(condition).trim();
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceCond = {};
      if (minPrice !== undefined && minPrice !== '') {
        const minP = Number(minPrice);
        if (Number.isFinite(minP) && minP >= 0) priceCond.$gte = minP;
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        const maxP = Number(maxPrice);
        if (Number.isFinite(maxP) && maxP >= 0) priceCond.$lte = maxP;
      }
      if (Object.keys(priceCond).length > 0) filter.sellingPrice = priceCond;
    }

    if (inStock === 'true') {
      filter.$expr = { $gt: [{ $subtract: ['$stock', { $ifNull: ['$reservedStock', 0] }] }, 0] };
    }

    const andConditions = [];

    if (collection) {
      const c = String(collection).toLowerCase();
      if (c === 'under-499') {
        filter.sellingPrice = { ...(filter.sellingPrice || {}), $lte: 499 };
      } else if (c === 'best-deals') {
        andConditions.push({
          $or: [
            { discountPercent: { $gt: 0 } },
            { sellingPrice: { $lte: 499 } },
            { tags: { $in: ['best-deals', 'deals'] } },
          ],
        });
      } else if (c === 'new-arrivals') {
        filter.isNewArrival = true;
      } else if (c === 'best-sellers') {
        filter.isBestSeller = true;
      } else if (c === 'featured') {
        filter.isFeatured = true;
      } else if (c === 'vintage' || c === 'vintage-vibes') {
        filter.tags = { $in: ['vintage', 'vintage-vibes', 'retro'] };
      } else if (c === 'everyday' || c === 'everyday-casual') {
        filter.tags = { $in: ['everyday', 'everyday-casual', 'casual', 'essentials'] };
      } else if (c === 'minimal-chic') {
        filter.tags = { $in: ['minimal-chic', 'minimal', 'chic'] };
      } else if (c === 'party' || c === 'party-ready') {
        filter.tags = { $in: ['party', 'party-ready', 'evening', 'festive'] };
      } else if (c === 'ethnic-elegance') {
        filter.tags = { $in: ['ethnic-elegance', 'ethnic', 'kurti'] };
      } else if (c === 'office-wear') {
        filter.tags = { $in: ['office-wear', 'office', 'formal', 'tailored'] };
      } else if (c === 'premium') {
        filter.tags = { $in: ['premium', 'designer', 'luxury'] };
      }
    }

    if (search) {
      const q = escapeRegex(cleanString(String(search), { maxLength: 100, allowNewlines: false }));
      if (q) {
        const matchedCategories = await Category.find({
          name: { $regex: q, $options: 'i' },
          isActive: true,
        }).select('_id');
        const catIds = matchedCategories.map((c) => c._id);

        andConditions.push({
          $or: [
            { name: { $regex: q, $options: 'i' } },
            { brand: { $regex: q, $options: 'i' } },
            { description: { $regex: q, $options: 'i' } },
            { tags: { $regex: q, $options: 'i' } },
            { color: { $regex: q, $options: 'i' } },
            ...(catIds.length > 0 ? [{ category: { $in: catIds } }] : []),
          ],
        });
      }
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { sellingPrice: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortObj = { sellingPrice: -1, createdAt: -1 };
    else if (sort === 'popularity') sortObj = { soldCount: -1, viewsCount: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    // Scope facets (brands, colors, sizes, conditions) to the selected category & search query
    const needFacets = includeFacets !== '0' && includeFacets !== 'false';
    const facetScope = { isActive: true, isDraft: false };
    if (filter.category) facetScope.category = filter.category;
    if (andConditions.length > 0) facetScope.$and = andConditions;

    const [productsRaw, total, brands, colors, sizes, conditions] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
      needFacets ? Product.distinct('brand', facetScope) : Promise.resolve([]),
      needFacets ? Product.distinct('color', facetScope) : Promise.resolve([]),
      needFacets ? Product.distinct('sizes', facetScope) : Promise.resolve([]),
      needFacets ? Product.distinct('condition', facetScope) : Promise.resolve([]),
    ]);

    const responseBody = {
      products: productsRaw.map(enrichLeanProduct),
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
      facets: {
        brands: brands.filter(Boolean).sort(),
        colors: colors.filter(Boolean).sort(),
        sizes: sizes.filter(Boolean),
        conditions: conditions.filter(Boolean),
      },
    };
    setCache(cacheKey, responseBody, 12000);
    res.json(responseBody);
  } catch (err) {
    next(err);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    await releaseExpiredReservations();
    const param = String(req.params.id || '').trim();
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param, isActive: true, isDraft: false }
      : { slug: param.toLowerCase(), isActive: true, isDraft: false };

    const product = await Product.findOneAndUpdate(
      query,
      { $inc: { viewsCount: 1 } },
      { new: true }
    ).populate('category', 'name slug');

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const relatedRaw = await Product.find({
      _id: { $ne: product._id },
      category: product.category?._id || product.category,
      isActive: true,
      isDraft: false,
      $expr: { $gt: [{ $subtract: ['$stock', '$reservedStock'] }, 0] },
    })
      .populate('category', 'name slug')
      .limit(5)
      .sort({ createdAt: -1 })
      .lean();

    res.set('Cache-Control', 'no-store');
    res.json({ product, related: relatedRaw.map(enrichLeanProduct) });
  } catch (err) {
    next(err);
  }
};

exports.getSearchSuggestions = async (req, res, next) => {
  try {
    const raw = cleanString(String(req.query.q || ''), { maxLength: 60, allowNewlines: false });
    if (!raw || raw.length < 2) {
      return res.json({ suggestions: [] });
    }
    const q = escapeRegex(raw);
    const products = await Product.find({
      isActive: true,
      isDraft: false,
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { brand: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ],
    })
      .select('name slug sellingPrice images')
      .limit(6)
      .sort({ viewsCount: -1 })
      .lean();

    res.json({ suggestions: products });
  } catch (err) {
    next(err);
  }
};

exports.getAdminProducts = async (req, res, next) => {
  try {
    const { search, category, status, sort = 'newest', page = 1, limit = 20 } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (status === 'active') {
      filter.isActive = true;
      filter.isDraft = false;
    } else if (status === 'inactive') {
      filter.isActive = false;
    } else if (status === 'draft') {
      filter.isDraft = true;
    } else if (status === 'low-stock') {
      filter.stock = { $gt: 0, $lte: 1 };
    } else if (status === 'out-of-stock') {
      filter.stock = 0;
    } else if (status === 'demo') {
      filter.isDemo = true;
    } else if (status === 'real') {
      filter.isDemo = false;
    }

    if (search) {
      const q = escapeRegex(cleanString(String(search), { maxLength: 100, allowNewlines: false }));
      if (q) {
        filter.$or = [
          { name: { $regex: q, $options: 'i' } },
          { sku: { $regex: q, $options: 'i' } },
          { brand: { $regex: q, $options: 'i' } },
        ];
      }
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { sellingPrice: 1 };
    else if (sort === 'price_desc') sortObj = { sellingPrice: -1 };
    else if (sort === 'stock_asc') sortObj = { stock: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name slug');
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

exports.uploadProductImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'Please select at least one image to upload.' });
    }

    verifyImageSignatures(req.files);

    const uploaded = [];
    for (const file of req.files) {
      if (isCloudinaryConfigured()) {
        const result = await uploadBufferToCloudinary(file.buffer, 'the-meow-fashion/products');
        uploaded.push(result);
      } else {
        uploaded.push(saveLocalProductImage(file));
      }
    }

    res.status(201).json({
      images: uploaded,
      storage: isCloudinaryConfigured() ? 'cloudinary' : 'local-dev',
    });
  } catch (err) {
    next(err);
  }
};

const parseProductPayload = (body) => {
  const imagesInput = Array.isArray(body.images) ? body.images : [];
  const images = imagesInput
    .filter((img) => img && isSafeUrl(img.url))
    .map((img) => ({
      url: String(img.url).trim(),
      publicId: cleanString(img.publicId || '', { maxLength: 200, allowNewlines: false }),
      isMain: Boolean(img.isMain),
    }));

  const sizes = Array.isArray(body.sizes)
    ? body.sizes.filter((s) => ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'].includes(s))
    : ['M'];

  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => cleanString(String(t), { maxLength: 40, allowNewlines: false }).toLowerCase()).filter(Boolean)
    : typeof body.tags === 'string'
      ? body.tags.split(',').map((t) => cleanString(t, { maxLength: 40, allowNewlines: false }).toLowerCase()).filter(Boolean)
      : [];

  return {
    name: cleanString(body.name, { maxLength: 160, allowNewlines: false }),
    description: cleanString(body.description, { maxLength: 4000 }),
    sku: cleanString(body.sku, { maxLength: 60, allowNewlines: false }).toUpperCase(),
    brand: cleanString(body.brand || 'Curated Boutique', { maxLength: 80, allowNewlines: false }),
    category: body.category,
    subcategory: cleanString(body.subcategory || '', { maxLength: 80, allowNewlines: false }),
    sellingPrice: Number(body.sellingPrice),
    originalPrice: body.originalPrice ? Number(body.originalPrice) : null,
    originalPriceVerified:
      body.originalPrice && Number(body.originalPrice) > Number(body.sellingPrice)
        ? body.originalPriceVerified !== false
        : false,
    images,
    sizes: sizes.length > 0 ? sizes : ['Free Size'],
    color: cleanString(body.color || '', { maxLength: 60, allowNewlines: false }),
    material: cleanString(body.material || '', { maxLength: 120, allowNewlines: false }),
    fit: cleanString(body.fit || '', { maxLength: 80, allowNewlines: false }),
    condition: ['Like New', 'Excellent', 'Good'].includes(body.condition) ? body.condition : 'Excellent',
    measurements: {
      bust: cleanString(body.measurements?.bust || '', { maxLength: 60, allowNewlines: false }),
      waist: cleanString(body.measurements?.waist || '', { maxLength: 60, allowNewlines: false }),
      hips: cleanString(body.measurements?.hips || '', { maxLength: 60, allowNewlines: false }),
      length: cleanString(body.measurements?.length || '', { maxLength: 60, allowNewlines: false }),
      shoulder: cleanString(body.measurements?.shoulder || '', { maxLength: 60, allowNewlines: false }),
      notes: cleanString(body.measurements?.notes || '', { maxLength: 200 }),
    },
    defects: cleanString(body.defects || 'None. Carefully inspected boutique garment.', { maxLength: 500 }),
    stock: Math.max(0, parseInt(body.stock, 10) || 0),
    lowStockThreshold: Math.max(0, parseInt(body.lowStockThreshold ?? 1, 10) || 1),
    isFeatured: Boolean(body.isFeatured),
    isNewArrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : true,
    isBestSeller: Boolean(body.isBestSeller),
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    isDraft: Boolean(body.isDraft),
    tags,
  };
};

exports.createProduct = async (req, res, next) => {
  try {
    const payload = parseProductPayload(req.body);
    if (!payload.name || !payload.description || !payload.sku || !payload.category || !payload.sellingPrice) {
      return res.status(400).json({ message: 'Name, description, SKU, category, and selling price are required.' });
    }
    if (!payload.images || payload.images.length === 0) {
      return res.status(400).json({ message: 'At least one valid product image is required.' });
    }

    const catExists = await Category.findById(payload.category);
    if (!catExists) {
      return res.status(400).json({ message: 'Selected category does not exist.' });
    }

    const product = await Product.create(payload);

    await InventoryLog.create({
      product: product._id,
      productName: product.name,
      sku: product.sku,
      previousStock: 0,
      newStock: product.stock,
      change: product.stock,
      reason: 'Initial Stock',
      changedBy: req.user._id,
    });

    const populated = await product.populate('category', 'name slug');
    invalidateCachePrefix('products:');
    res.status(201).json({ product: populated, message: 'Product added successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const prevStock = product.stock;
    const payload = parseProductPayload({ ...product.toObject(), ...req.body });

    if (payload.category) {
      const catExists = await Category.findById(payload.category);
      if (!catExists) {
        return res.status(400).json({ message: 'Selected category does not exist.' });
      }
    }

    Object.assign(product, payload);
    product.isDemo = false;
    await product.save();

    if (prevStock !== product.stock) {
      await InventoryLog.create({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        previousStock: prevStock,
        newStock: product.stock,
        change: product.stock - prevStock,
        reason: 'Admin Update',
        changedBy: req.user._id,
      });
    }

    const populated = await product.populate('category', 'name slug');
    invalidateCachePrefix('products:');
    res.json({ product: populated, message: 'Product updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.toggleProductStatus = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (req.body.isActive !== undefined) {
      product.isActive = Boolean(req.body.isActive);
    } else {
      product.isActive = !product.isActive;
    }
    if (product.isActive && product.isDraft && req.body.publish) {
      product.isDraft = false;
    }

    await product.save();
    invalidateCachePrefix('products:');
    res.json({ product, message: `Product ${product.isActive ? 'activated' : 'deactivated'}.` });
  } catch (err) {
    next(err);
  }
};

exports.updateProductStock = async (req, res, next) => {
  try {
    const newStock = parseInt(req.body.stock, 10);
    if (Number.isNaN(newStock) || newStock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative integer.' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const prevStock = product.stock;
    product.stock = newStock;
    await product.save();

    if (prevStock !== newStock) {
      await InventoryLog.create({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        previousStock: prevStock,
        newStock,
        change: newStock - prevStock,
        reason: newStock > prevStock ? 'Restock' : 'Adjustment',
        note: cleanString(req.body.note || '', { maxLength: 200 }),
        changedBy: req.user._id,
      });
    }

    invalidateCachePrefix('products:');
    res.json({ product, message: 'Stock updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateProductPricing = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (req.body.sellingPrice !== undefined) {
      const sp = Number(req.body.sellingPrice);
      if (!Number.isFinite(sp) || sp <= 0) {
        return res.status(400).json({ message: 'Selling price must be greater than 0.' });
      }
      product.sellingPrice = sp;
    }

    if (req.body.originalPrice !== undefined) {
      if (req.body.originalPrice === '' || req.body.originalPrice === null) {
        product.originalPrice = null;
        product.originalPriceVerified = false;
      } else {
        const op = Number(req.body.originalPrice);
        if (!Number.isFinite(op) || op < 0) {
          return res.status(400).json({ message: 'Original price must be 0 or greater.' });
        }
        product.originalPrice = op;
        product.originalPriceVerified =
          req.body.originalPriceVerified !== false && op > product.sellingPrice;
      }
    } else if (product.originalPrice) {
      product.originalPriceVerified =
        req.body.originalPriceVerified !== false && product.originalPrice > product.sellingPrice;
    }

    await product.save();
    invalidateCachePrefix('products:');
    const populated = await product.populate('category', 'name slug');
    res.json({ product: populated, message: 'Product pricing updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    for (const img of product.images || []) {
      if (img.publicId) {
        await deleteFromCloudinary(img.publicId);
      }
    }

    await product.deleteOne();
    invalidateCachePrefix('products:');
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.seedDemoProductsAdmin = async (req, res, next) => {
  try {
    const { inserted } = await seedDemoProducts();
    invalidateCachePrefix('products:');
    res.json({
      inserted,
      message:
        inserted > 0
          ? `Added ${inserted} demo products.`
          : 'All demo products are already present.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteDemoProductsAdmin = async (req, res, next) => {
  try {
    const result = await Product.deleteMany({ isDemo: true });
    invalidateCachePrefix('products:');
    res.json({
      deletedCount: result.deletedCount || 0,
      message: `Removed ${result.deletedCount || 0} demo product(s).`,
    });
  } catch (err) {
    next(err);
  }
};

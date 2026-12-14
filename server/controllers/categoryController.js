const Category = require('../models/Category');
const Product = require('../models/Product');
const { cleanString, isSafeUrl } = require('../utils/sanitize');
const { isCloudinaryConfigured, uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { verifyImageSignatures } = require('../middleware/uploadMiddleware');
const { seedDemoCategories } = require('../utils/demoCatalog');
const { getCache, setCache } = require('../utils/memoryCache');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const saveLocalImageFallback = (file) => {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const ext = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
  const filename = `cat-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
  return { url: `/uploads/${filename}`, publicId: '' };
};

exports.getCategories = async (req, res, next) => {
  try {
    const cached = getCache('categories:public');
    if (cached) {
      return res.json(cached);
    }

    const totalCategories = await Category.countDocuments();
    if (totalCategories === 0) {
      await seedDemoCategories();
    }

    const [categories, counts] = await Promise.all([
      Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
      Product.aggregate([
        { $match: { isActive: true, isDraft: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));
    const body = { categories: enriched };
    setCache('categories:public', body, 20000);
    res.json(body);
  } catch (err) {
    next(err);
  }
};

exports.seedPresetCategories = async (req, res, next) => {
  try {
    const { inserted } = await seedDemoCategories();
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    res.json({
      categories,
      inserted,
      message: inserted > 0 ? `Added ${inserted} preset demo categories.` : 'All preset categories are already present.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat.toObject(),
      productCount: countMap.get(String(cat._id)) || 0,
    }));
    res.json({ categories: enriched });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const name = cleanString(req.body.name, { maxLength: 80, allowNewlines: false });
    const description = cleanString(req.body.description || '', { maxLength: 500 });
    const displayOrder = Number(req.body.displayOrder || 0);
    const isActive = req.body.isActive !== undefined ? req.body.isActive !== 'false' && req.body.isActive !== false : true;

    if (!name) {
      return res.status(400).json({ message: 'Category name is required.' });
    }

    let image = { url: '', publicId: '' };
    if (req.file) {
      verifyImageSignatures([req.file]);
      if (isCloudinaryConfigured()) {
        image = await uploadBufferToCloudinary(req.file.buffer, 'the-meow-fashion/categories');
      } else {
        image = saveLocalImageFallback(req.file);
      }
    } else if (req.body.imageUrl && isSafeUrl(req.body.imageUrl)) {
      image = { url: req.body.imageUrl.trim(), publicId: '' };
    }

    const category = await Category.create({
      name,
      description,
      displayOrder,
      isActive,
      image,
    });

    res.status(201).json({ category, message: 'Category created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    if (req.body.name !== undefined) {
      const name = cleanString(req.body.name, { maxLength: 80, allowNewlines: false });
      if (!name) return res.status(400).json({ message: 'Category name cannot be empty.' });
      category.name = name;
    }
    if (req.body.description !== undefined) {
      category.description = cleanString(req.body.description, { maxLength: 500 });
    }
    if (req.body.displayOrder !== undefined) {
      category.displayOrder = Number(req.body.displayOrder || 0);
    }
    if (req.body.isActive !== undefined) {
      category.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
    }

    if (req.file) {
      verifyImageSignatures([req.file]);
      if (category.image?.publicId) {
        await deleteFromCloudinary(category.image.publicId);
      }
      if (isCloudinaryConfigured()) {
        category.image = await uploadBufferToCloudinary(req.file.buffer, 'the-meow-fashion/categories');
      } else {
        category.image = saveLocalImageFallback(req.file);
      }
    } else if (req.body.imageUrl && isSafeUrl(req.body.imageUrl)) {
      category.image = { url: req.body.imageUrl.trim(), publicId: '' };
    }

    await category.save();
    res.json({ category, message: 'Category updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    const productCount = await Product.countDocuments({ category: category._id });
    const reassignTo = String(req.query.reassignTo || '').trim();

    if (productCount > 0) {
      if (reassignTo && reassignTo !== String(category._id)) {
        const target = await Category.findById(reassignTo);
        if (!target) {
          return res.status(400).json({ message: 'Target category for reassignment not found.' });
        }
        await Product.updateMany({ category: category._id }, { $set: { category: target._id } });
      } else {
        return res.status(400).json({
          message: `Cannot delete "${category.name}" because ${productCount} product(s) belong to it. Select a replacement category or delete those products first.`,
          productCount,
        });
      }
    }

    if (category.image?.publicId) {
      await deleteFromCloudinary(category.image.publicId);
    }

    await category.deleteOne();
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

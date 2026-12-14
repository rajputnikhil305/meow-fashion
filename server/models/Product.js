const mongoose = require('mongoose');

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '' },
    isMain: { type: Boolean, default: false },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: 4000,
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 60,
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Curated Boutique',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    subcategory: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [1, 'Selling price must be positive'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      default: null,
    },
    originalPriceVerified: {
      type: Boolean,
      default: true,
    },
    discountPercent: {
      type: Number,
      min: 0,
      max: 99,
      default: 0,
    },
    images: {
      type: [productImageSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one product image is required',
      },
    },
    sizes: {
      type: [String],
      enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'],
      default: ['M'],
    },
    color: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    material: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    fit: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    condition: {
      type: String,
      enum: ['Like New', 'Excellent', 'Good'],
      default: 'Excellent',
    },
    measurements: {
      bust: { type: String, trim: true, default: '' },
      waist: { type: String, trim: true, default: '' },
      hips: { type: String, trim: true, default: '' },
      length: { type: String, trim: true, default: '' },
      shoulder: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },
    defects: {
      type: String,
      trim: true,
      maxlength: 500,
      default: 'None. Carefully inspected boutique garment.',
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 1,
    },
    reservedStock: {
      type: Number,
      min: [0, 'Reserved stock cannot be negative'],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 1,
    },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: true },
    isBestSeller: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    isDraft: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
    tags: [{ type: String, trim: true, lowercase: true }],
    soldCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('availableStock').get(function () {
  return Math.max(0, (this.stock || 0) - (this.reservedStock || 0));
});

productSchema.virtual('stockStatus').get(function () {
  const avail = Math.max(0, (this.stock || 0) - (this.reservedStock || 0));
  if (avail <= 0) return 'Out of Stock';
  if (avail <= this.lowStockThreshold) return 'Low Stock';
  return 'In Stock';
});

productSchema.pre('validate', function () {
  if (this.name && (!this.slug || this.isModified('name'))) {
    const base = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const suffix = this.sku
      ? this.sku.toLowerCase().replace(/[^a-z0-9]+/g, '')
      : Math.random().toString(36).slice(2, 6);
    this.slug = `${base}-${suffix}`;
  }

  if (
    this.originalPriceVerified !== false &&
    this.originalPrice &&
    this.originalPrice > this.sellingPrice
  ) {
    this.originalPriceVerified = true;
    this.discountPercent = Math.round(
      ((this.originalPrice - this.sellingPrice) / this.originalPrice) * 100
    );
  } else {
    this.discountPercent = 0;
  }

  if (Array.isArray(this.images) && this.images.length > 0) {
    const hasMain = this.images.some((img) => img.isMain);
    if (!hasMain) {
      this.images[0].isMain = true;
    }
  }
});

productSchema.index({
  name: 'text',
  brand: 'text',
  description: 'text',
  tags: 'text',
  color: 'text',
});
productSchema.index({ category: 1, isActive: 1, isDraft: 1 });
productSchema.index({ sellingPrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ soldCount: -1 });

module.exports = mongoose.model('Product', productSchema);

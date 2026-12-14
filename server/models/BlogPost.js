const mongoose = require('mongoose');

const blogPostSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Article title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Fashion Tips',
        'Boutique Styling',
        'Capsule Wardrobe',
        'Sustainable Fashion',
        'Garment Care',
      ],
      default: 'Boutique Styling',
    },
    excerpt: {
      type: String,
      required: [true, 'Excerpt is required'],
      trim: true,
      maxlength: 400,
    },
    content: {
      type: String,
      required: [true, 'Article content is required'],
      trim: true,
      maxlength: 12000,
    },
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    author: {
      type: String,
      trim: true,
      default: 'THE MEOW FASHION Editorial',
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

blogPostSchema.pre('validate', function () {
  if (this.title && (!this.slug || this.isModified('title'))) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
});

module.exports = mongoose.model('BlogPost', blogPostSchema);

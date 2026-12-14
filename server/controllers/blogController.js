const BlogPost = require('../models/BlogPost');
const { cleanString, isSafeUrl } = require('../utils/sanitize');

exports.getPublishedPosts = async (req, res, next) => {
  try {
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit || 12, 10) || 12));
    const posts = await BlogPost.find({ isPublished: true })
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ posts });
  } catch (err) {
    next(err);
  }
};

exports.getPostBySlug = async (req, res, next) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, isPublished: true });
    if (!post) {
      return res.status(404).json({ message: 'Article not found.' });
    }
    res.json({ post });
  } catch (err) {
    next(err);
  }
};

exports.getAdminPosts = async (req, res, next) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 });
    res.json({ posts });
  } catch (err) {
    next(err);
  }
};

exports.createPost = async (req, res, next) => {
  try {
    const title = cleanString(req.body.title || '', { maxLength: 160, allowNewlines: false });
    const excerpt = cleanString(req.body.excerpt || '', { maxLength: 400 });
    const content = cleanString(req.body.content || '', { maxLength: 12000 });
    const author = cleanString(req.body.author || 'THE MEOW FASHION Editorial', {
      maxLength: 80,
      allowNewlines: false,
    });
    const allowedCats = [
      'Fashion Tips',
      'Boutique Styling',
      'Capsule Wardrobe',
      'Sustainable Fashion',
      'Garment Care',
    ];
    const category = allowedCats.includes(req.body.category) ? req.body.category : 'Boutique Styling';
    const coverUrl = String(req.body.coverImageUrl || req.body.coverImage?.url || '').trim();
    const isPublished = req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : true;

    if (!title || !excerpt || !content) {
      return res.status(400).json({ message: 'Title, excerpt, and article content are required.' });
    }

    const post = await BlogPost.create({
      title,
      excerpt,
      content,
      category,
      author,
      isPublished,
      coverImage: {
        url: coverUrl && isSafeUrl(coverUrl) ? coverUrl : '',
        publicId: '',
      },
    });

    res.status(201).json({ post, message: 'Article published.' });
  } catch (err) {
    next(err);
  }
};

exports.updatePost = async (req, res, next) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Article not found.' });
    }

    if (req.body.title !== undefined) {
      post.title = cleanString(req.body.title, { maxLength: 160, allowNewlines: false });
    }
    if (req.body.excerpt !== undefined) {
      post.excerpt = cleanString(req.body.excerpt, { maxLength: 400 });
    }
    if (req.body.content !== undefined) {
      post.content = cleanString(req.body.content, { maxLength: 12000 });
    }
    if (req.body.category !== undefined) {
      const allowedCats = [
        'Fashion Tips',
        'Boutique Styling',
        'Capsule Wardrobe',
        'Sustainable Fashion',
        'Garment Care',
      ];
      if (!allowedCats.includes(req.body.category)) {
        return res.status(400).json({ message: 'Invalid article category.' });
      }
      post.category = req.body.category;
    }
    if (req.body.author !== undefined) {
      post.author = cleanString(req.body.author, { maxLength: 80, allowNewlines: false });
    }
    if (req.body.isPublished !== undefined) {
      post.isPublished = Boolean(req.body.isPublished);
    }
    const coverUrl = String(req.body.coverImageUrl || req.body.coverImage?.url || '').trim();
    if (req.body.coverImageUrl !== undefined || req.body.coverImage !== undefined) {
      post.coverImage = {
        url: coverUrl && isSafeUrl(coverUrl) ? coverUrl : '',
        publicId: '',
      };
    }

    await post.save();
    res.json({ post, message: 'Article updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Article not found.' });
    }
    res.json({ message: 'Article deleted.' });
  } catch (err) {
    next(err);
  }
};

const multer = require('multer');

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error('Only JPEG, PNG, and WebP images are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per image
    files: 6,
  },
});

// Verify actual magic bytes of uploaded image buffers to prevent MIME spoofing
const verifyImageSignatures = (files = []) => {
  for (const file of files) {
    const buf = file.buffer;
    if (!buf || buf.length < 12) {
      const err = new Error('Uploaded file is empty or corrupted.');
      err.statusCode = 400;
      throw err;
    }

    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isWebp =
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      const err = new Error(`File "${file.originalname}" is not a valid JPEG, PNG, or WebP image.`);
      err.statusCode = 400;
      throw err;
    }
  }
};

module.exports = {
  upload,
  verifyImageSignatures,
};

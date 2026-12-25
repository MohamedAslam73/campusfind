const path = require('node:path');
const multer = require('multer');

const MAX_IMAGE_SIZE_BYTES = 400 * 1024; // 400 KB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png'];

function hasValidImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  // PNG: 89 50 4E 47
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  return isJpeg || isPng;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimeOk = ALLOWED_MIME_TYPES.includes(file.mimetype);
    const extOk = ALLOWED_EXTENSIONS.includes(ext);

    if (!mimeOk || !extOk) {
      const err = new Error('Only JPG, JPEG, and PNG image formats are allowed.');
      err.statusCode = 400;
      return cb(err);
    }

    return cb(null, true);
  },
});

/**
 * Middleware for optional single image upload (`image` field).
 * Accepts both multipart/form-data (with or without file) and standard JSON requests.
 */
function optionalImageUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  return upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Image size must not exceed 400 KB.',
            errors: { image: 'Image size must not exceed 400 KB.' },
          });
        }
        return res.status(400).json({
          success: false,
          message: err.message,
          errors: { image: err.message },
        });
      }

      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
        errors: { image: err.message },
      });
    }

    if (req.file && !hasValidImageMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image file. Only genuine JPG, JPEG, and PNG files are allowed.',
        errors: { image: 'Invalid image file. Upload a valid JPG, JPEG, or PNG image.' },
      });
    }

    return next();
  });
}

module.exports = {
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_MIME_TYPES,
  ALLOWED_EXTENSIONS,
  hasValidImageMagicBytes,
  optionalImageUpload,
};

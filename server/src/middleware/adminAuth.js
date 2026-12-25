const jwt = require('jsonwebtoken');

const JWT_EXPIRES_IN = '8h';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || process.env.ADMIN_SECRET;
  if (secret && secret.trim()) {
    return secret.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be defined in production.');
  }
  return 'campusfind-local-dev-jwt-secret';
}

function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      role: admin.role || 'admin',
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const decoded = jwt.verify(token, getJwtSecret());
  if (!decoded || decoded.role !== 'admin') {
    return null;
  }
  return decoded;
}

/**
 * Middleware that protects admin-only endpoints (edit, status update, delete).
 */
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Admin authentication required. Please log in as admin.',
    });
  }

  try {
    const payload = verifyAdminToken(token);
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin token. Please log in again.',
      });
    }

    req.admin = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Admin session expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid admin token. Please log in again.',
    });
  }
}

module.exports = {
  JWT_EXPIRES_IN,
  getJwtSecret,
  signAdminToken,
  verifyAdminToken,
  requireAdmin,
};

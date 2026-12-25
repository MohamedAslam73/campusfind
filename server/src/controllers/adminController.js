const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { signAdminToken } = require('../middleware/adminAuth');

/**
 * POST /api/admin/login
 * Authenticates admin credentials stored in MongoDB using bcrypt and returns a signed JWT.
 */
async function loginAdmin(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const admin = await Admin.findOne({ email }).select('+passwordHash');
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin email or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid admin email or password.',
      });
    }

    const token = signAdminToken(admin);
    const decoded = jwt.decode(token);

    return res.status(200).json({
      success: true,
      message: 'Admin login successful.',
      data: {
        token,
        admin: {
          id: admin._id,
          email: admin.email,
          role: admin.role,
        },
        expiresAt: decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : null,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/me
 * Returns the authenticated admin profile if JWT is valid.
 */
function getAdminProfile(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      admin: req.admin,
    },
  });
}

module.exports = {
  loginAdmin,
  getAdminProfile,
};

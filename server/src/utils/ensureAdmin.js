const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

const SALT_ROUNDS = 10;

/**
 * Ensures an admin account exists in MongoDB with a bcrypt-hashed password.
 * Never stores plain-text passwords in the database.
 */
async function ensureAdmin({ updateExisting = false } = {}) {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.warn(
      'Admin bootstrap skipped: set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to enable admin login.'
    );
    return null;
  }

  if (password.includes('change-this') || password.length < 8) {
    console.warn(
      'Warning: ADMIN_PASSWORD is short or still a placeholder. Use a strong password in production.'
    );
  }

  const existing = await Admin.findOne({ email }).select('+passwordHash');
  if (existing && !updateExisting) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  if (existing) {
    existing.passwordHash = passwordHash;
    await existing.save();
    console.log(`Admin password updated (bcrypt-hashed) for: ${email}`);
    return existing;
  }

  const admin = await Admin.create({
    email,
    passwordHash,
    role: 'admin',
  });

  console.log(`Admin account created in MongoDB (bcrypt-hashed) for: ${email}`);
  return admin;
}

module.exports = ensureAdmin;

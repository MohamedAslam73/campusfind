const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const ensureAdmin = require('../utils/ensureAdmin');

async function run() {
  try {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
    await connectDB(uri);
    await ensureAdmin({ updateExisting: true });
    console.log('Admin seed complete.');
  } catch (err) {
    console.error('Failed to seed admin account:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

run();

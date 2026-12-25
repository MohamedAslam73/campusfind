const mongoose = require('mongoose');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    readyState,
    status: READY_STATE_LABELS[readyState] || 'unknown',
    name: readyState === 1 ? mongoose.connection.name : null,
  };
}

function validateMongoUri(uri) {
  if (!uri || !String(uri).trim()) {
    throw new Error(
      'MONGODB_URI is not defined. Please add your MongoDB Atlas connection string to server/.env'
    );
  }

  const trimmed = String(uri).trim();
  if (/PASTE_YOUR|YOUR_MONGODB|YOUR_USERNAME|YOUR_PASSWORD|YOUR_CLUSTER|<username>|<password>|<db_password>/i.test(trimmed)) {
    throw new Error(
      'MONGODB_URI in server/.env is still a placeholder. Replace it with your real MongoDB Atlas URI.'
    );
  }

  if (!trimmed.startsWith('mongodb://') && !trimmed.startsWith('mongodb+srv://')) {
    throw new Error(
      'Invalid MONGODB_URI format. It must start with "mongodb+srv://" (Atlas) or "mongodb://" (local).'
    );
  }

  return trimmed;
}

function logConnectionHints(err) {
  const msg = err?.message || '';
  if (/bad auth|Authentication failed/i.test(msg) || err?.code === 8000) {
    console.error(
      'Hint: Check your MongoDB Atlas username/password. If the password contains special characters (like @, #, :), URL-encode them.'
    );
  } else if (/ENOTFOUND|querySrv/i.test(msg)) {
    console.error(
      'Hint: Could not resolve the MongoDB Atlas cluster hostname. Double-check the URI and your internet/DNS connection.'
    );
  } else if (/timed out|ECONNREFUSED|ServerSelectionError/i.test(msg) || err?.name === 'MongooseServerSelectionError') {
    console.error(
      'Hint: Ensure your IP address (or 0.0.0.0/0 for dev) is whitelisted under MongoDB Atlas → Network Access, and the cluster is running.'
    );
  }
}

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected successfully.');
  });
}

/**
 * Establishes connection to MongoDB (Atlas or local) using Mongoose.
 * Throws a clear, actionable error if MONGODB_URI is missing, placeholder, or unreachable.
 */
async function connectDB(uri) {
  const validUri = validateMongoUri(uri);

  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  try {
    const conn = await mongoose.connect(validUri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(`MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    logConnectionHints(err);
    throw err;
  }
}

module.exports = connectDB;
module.exports.getDatabaseStatus = getDatabaseStatus;
module.exports.validateMongoUri = validateMongoUri;

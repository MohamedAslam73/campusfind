const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const itemRoutes = require('./routes/itemRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { getDatabaseStatus } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());

  const allowedOrigins = (process.env.CLIENT_URL || 'http://127.0.0.1:5173,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no origin (curl, Postman, same-origin server probes)
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsErr = new Error(`Origin ${origin} not allowed by CORS`);
        corsErr.statusCode = 403;
        return callback(corsErr);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => {
    const database = getDatabaseStatus();
    res.status(200).json({
      success: true,
      service: 'CampusFind API',
      environment: process.env.NODE_ENV || 'development',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/items', itemRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;

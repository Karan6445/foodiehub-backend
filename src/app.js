const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const connectDB = require('./config/db');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(','),
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again shortly.',
  },
});

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'FoodieHub Backend API is running',
    health: '/api/v1/health',
  });
});

// Ensure MongoDB connection is established (essential for Vercel serverless cold starts)
app.use('/api/v1', async (req, _res, next) => {
  if (req.path === '/health') return next();
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use('/api/v1', limiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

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

app.use('/api/v1', limiter, apiRoutes);
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'FoodieHub Backend API is running',
    health: '/api/v1/health',
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;

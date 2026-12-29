const connectDB = require('./config/db');
const env = require('./config/env');
const app = require('./app');

async function start() {
  await connectDB();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`FoodieHub API listening on http://localhost:${env.port}/api/v1`);
  });
}

start().catch((err) => {
  console.error('Failed to start FoodieHub server:', err);
  process.exit(1);
});

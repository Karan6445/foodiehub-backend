const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

async function connectDB() {
  // Windows/Node.js c-ares sometimes refuses local SRV lookups for Atlas URIs
  if (env.mongodbUri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // Fall back to system resolver
    }
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 12000,
  });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;

const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

let cachedPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  // Windows/Node.js c-ares sometimes refuses local SRV lookups for Atlas URIs
  if (
    process.platform === 'win32' &&
    env.mongodbUri.startsWith('mongodb+srv://')
  ) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // Fall back to system resolver
    }
  }

  mongoose.set('strictQuery', true);
  cachedPromise = mongoose
    .connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 12000,
      bufferCommands: false,
    })
    .then((m) => {
      console.log(
        `MongoDB connected: ${m.connection.host}/${m.connection.name}`
      );
      return m.connection;
    })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });

  return cachedPromise;
}

module.exports = connectDB;

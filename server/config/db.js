const dns = require('node:dns');
const mongoose = require('mongoose');
const User = require('../models/User');

let cachedConnectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (cachedConnectionPromise) {
    return cachedConnectionPromise;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  mongoose.set('strictQuery', true);

  const options = {
    autoIndex: process.env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10000,
  };

  cachedConnectionPromise = (async () => {
    try {
      const conn = await mongoose.connect(uri, options);
      console.log(`MongoDB connected: ${conn.connection.host}`);
      await User.ensureRoleScopedEmailIndex();
      return conn;
    } catch (err) {
      // On Windows / certain ISP or local DNS resolvers, Node's c-ares SRV lookup
      // can fail with querySrv ECONNREFUSED/ETIMEOUT. Retry once using public DNS.
      const isSrvLookupFailure =
        uri.startsWith('mongodb+srv://') &&
        (err.code === 'ECONNREFUSED' ||
          err.code === 'ETIMEOUT' ||
          String(err.message).includes('querySrv'));

      if (!isSrvLookupFailure) {
        cachedConnectionPromise = null;
        throw err;
      }

      console.warn('Default DNS SRV lookup failed; retrying MongoDB connection with public DNS (8.8.8.8, 1.1.1.1)...');
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const conn = await mongoose.connect(uri, options);
      console.log(`MongoDB connected: ${conn.connection.host}`);
      await User.ensureRoleScopedEmailIndex();
      return conn;
    }
  })();

  return cachedConnectionPromise;
};

module.exports = connectDB;

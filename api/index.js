const connectDB = require('../server/config/db');
const app = require('../server/app');

let initPromise = null;

const ensureReady = async () => {
  if (!initPromise) {
    initPromise = connectDB().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
};

module.exports = async (req, res) => {
  await ensureReady();
  return app(req, res);
};

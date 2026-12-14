const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { seedDemoCatalog } = require('../utils/demoCatalog');

const runSeed = async () => {
  await connectDB();
  const res = await seedDemoCatalog({ onlyIfEmpty: false });
  console.log(
    `Seed complete: ${res.categoriesTotal} categories (${res.categoriesInserted} new), ${res.productsInserted} new demo products, and ${res.blogCount} journal articles verified.`
  );
  await mongoose.disconnect();
  process.exit(0);
};

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

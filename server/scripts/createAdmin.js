const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const createAdmin = async () => {
  const name = (process.env.ADMIN_NAME || 'Store Owner').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const phone = (process.env.ADMIN_PHONE || '').trim();

  if (!email || !password || password.length < 8) {
    console.error(
      'Please set ADMIN_EMAIL and a strong ADMIN_PASSWORD (min 8 chars) in server/.env before running createAdmin.'
    );
    process.exit(1);
  }

  await connectDB();
  await User.ensureRoleScopedEmailIndex();

  let user = await User.findOne({ email, role: 'admin' }).select('+password');
  if (user) {
    user.role = 'admin';
    user.isActive = true;
    user.name = name;
    user.phone = phone || user.phone;
    user.password = password;
    await user.save();
    console.log(`Updated existing admin account: ${email}`);
  } else {
    user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created new admin account: ${email}`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

createAdmin().catch(async (err) => {
  console.error('Failed to create admin:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

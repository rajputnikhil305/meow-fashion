const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const connectDB = require('./config/db');
const app = require('./app');
const User = require('./models/User');
const { seedDemoCatalog } = require('./utils/demoCatalog');

const PORT = Number(process.env.PORT || 5000);

const ensureInitialAdminIfMissing = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const name = (process.env.ADMIN_NAME || 'Store Owner').trim();
  const phone = (process.env.ADMIN_PHONE || '').trim();

  if (!email || !password || password.length < 8 || password === 'ChangeThisStrongPassword123!') {
    return;
  }

  const existingAdminCount = await User.countDocuments({ role: 'admin' });
  if (existingAdminCount > 0) return;

  await User.ensureRoleScopedEmailIndex();
  const existingUser = await User.findOne({ email, role: 'admin' }).select('+password');
  if (existingUser) {
    existingUser.role = 'admin';
    existingUser.isActive = true;
    existingUser.password = password;
    await existingUser.save();
    console.log(`Promoted initial admin account: ${email}`);
  } else {
    await User.create({
      name,
      email,
      phone,
      password,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created initial admin account: ${email}`);
  }
};

const startServer = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('FATAL: JWT_SECRET must be set in server/.env and be at least 32 characters long.');
    process.exit(1);
  }

  await connectDB();
  await ensureInitialAdminIfMissing();
  await seedDemoCatalog({ onlyIfEmpty: true });

  app.listen(PORT, () => {
    console.log(`THE MEOW FASHION API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

const User = require('../models/User');
const { verifyToken } = require('../utils/generateToken');

const protect = async (req, res, next) => {
  try {
    let token = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const decoded = verifyToken(token);

    if (!decoded.id && decoded.role === 'admin' && decoded.email) {
      const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      if (!envAdminEmail || String(decoded.email).toLowerCase() !== envAdminEmail) {
        return res.status(401).json({ message: 'Invalid or expired admin session. Please log in again.' });
      }
      req.user = {
        _id: 'env-admin',
        name: (process.env.ADMIN_NAME || 'Store Owner').trim(),
        email: envAdminEmail,
        role: 'admin',
        isActive: true,
        tokenVersion: 0,
      };
      return next();
    }

    const user = await User.findById(decoded.id).select('-password +tokenVersion');

    if (!user) {
      return res.status(401).json({ message: 'Account no longer exists.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated. Please contact support.' });
    }

    if (Number(decoded.tv ?? 0) !== Number(user.tokenVersion ?? 0)) {
      return res.status(401).json({ message: 'Session revoked. Please sign in again.' });
    }

    if (user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({ message: 'Password recently changed. Please log in again.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session. Please log in again.' });
  }
};

module.exports = { protect };

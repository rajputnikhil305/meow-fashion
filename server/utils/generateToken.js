const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured and at least 32 characters long.');
  }
  return secret;
};

const generateToken = (userId, role, tokenVersion = 0, email = undefined) => {
  const expiresIn =
    role === 'admin'
      ? process.env.ADMIN_JWT_EXPIRES_IN || '12h'
      : process.env.JWT_EXPIRES_IN || '7d';

  const payload = {
    role,
    tv: Number(tokenVersion || 0),
  };
  if (userId) payload.id = userId;
  if (email) payload.email = String(email).toLowerCase();

  return jwt.sign(
    payload,
    getJwtSecret(),
    {
      expiresIn,
      issuer: 'the-meow-fashion',
      audience: 'the-meow-fashion-users',
    }
  );
};

const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret(), {
    issuer: 'the-meow-fashion',
    audience: 'the-meow-fashion-users',
  });
};

module.exports = {
  generateToken,
  verifyToken,
};

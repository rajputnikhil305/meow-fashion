const nodemailer = require('nodemailer');

const stripQuotes = (value = '') =>
  String(value || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '');

const getSmtpConfig = () => {
  const host = stripQuotes(process.env.SMTP_HOST);
  const port = Number(stripQuotes(process.env.SMTP_PORT) || 587);
  const secureEnv = stripQuotes(process.env.SMTP_SECURE).toLowerCase();
  const secure = secureEnv !== '' ? secureEnv === 'true' : port === 465;
  const user = stripQuotes(process.env.SMTP_USER);
  const rawPass = stripQuotes(process.env.SMTP_PASS);

  // Google displays 16-letter App Passwords with spaces every 4 chars; strip whitespace for Gmail
  const isGmail = host.toLowerCase().includes('gmail');
  const noSpacePass = rawPass.replace(/\s+/g, '');
  const pass = isGmail && noSpacePass.length === 16 ? noSpacePass : rawPass;

  let from = stripQuotes(process.env.EMAIL_FROM);
  if (!from || (isGmail && user && !from.toLowerCase().includes(user.toLowerCase()))) {
    from = user ? `"THE MEOW FASHION" <${user}>` : 'THE MEOW FASHION <no-reply@themeowfashion.com>';
  }

  return { host, port, secure, user, pass, from, isGmail };
};

const isSmtpConfigured = () => {
  const { host, user, pass } = getSmtpConfig();
  return Boolean(
    host &&
      user &&
      pass &&
      !user.includes('your_email') &&
      !pass.includes('your_app_password')
  );
};

let cachedTransporter = null;
let cachedConfigKey = '';
let verifyCache = { checkedAt: 0, ok: false, code: '' };

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  const cfg = getSmtpConfig();
  const key = `${cfg.host}|${cfg.port}|${cfg.secure}|${cfg.user}|${cfg.pass.length}`;
  if (!cachedTransporter || cachedConfigKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      requireTLS: !cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      tls: {
        minVersion: 'TLSv1.2',
      },
    });
    cachedConfigKey = key;
    verifyCache = { checkedAt: 0, ok: false, code: '' };
  }
  return cachedTransporter;
};

const verifySmtpConnection = async () => {
  if (!isSmtpConfigured()) {
    return { ok: false, code: 'SMTP_NOT_CONFIGURED' };
  }
  const now = Date.now();
  if (verifyCache.ok && now - verifyCache.checkedAt < 45000) {
    return { ok: true };
  }
  const transporter = getTransporter();
  if (!transporter) {
    return { ok: false, code: 'SMTP_NOT_CONFIGURED' };
  }
  try {
    await transporter.verify();
    verifyCache = { checkedAt: now, ok: true, code: '' };
    return { ok: true };
  } catch (err) {
    verifyCache = { checkedAt: 0, ok: false, code: err.code || 'SMTP_ERROR' };
    return {
      ok: false,
      code: err.code || 'SMTP_ERROR',
      responseCode: err.responseCode,
    };
  }
};

const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured()) {
    return { sent: false, mode: 'unconfigured' };
  }

  const transporter = getTransporter();
  const { from } = getSmtpConfig();
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });

  return { sent: true, messageId: info.messageId };
};

module.exports = {
  sendEmail,
  isSmtpConfigured,
  verifySmtpConnection,
  getSmtpConfig,
};

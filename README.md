# THE MEOW FASHION – WOMEN'S BOUTIQUE

Full-stack MERN e-commerce platform for curated pre-loved and second-hand women's clothing, featuring a boutique customer storefront and a separate role-protected admin dashboard.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Context API, Lucide React, React Hot Toast, Recharts
- **Backend:** Node.js, Express.js, MongoDB Atlas, Mongoose, JWT, bcryptjs
- **Services:** Cloudinary (product & category images), WhatsApp Click-to-Chat (`wa.me`) ordering workflow, Nodemailer (optional transactional emails)
- **Security:** Helmet, strict CORS origin checks, express-rate-limit, NoSQL operator stripping, XSS input sanitization, atomic stock updates, server-side price/coupon calculation, idempotent order placement

---

## Brand Logo Setup

Copy your uploaded logo file `the meow fashion.jpeg` into:

```text
frontend/public/assets/meow-fashion-logo.jpeg
```

The navbar, footer, customer login/register pages, admin login, and favicon automatically reference `/assets/meow-fashion-logo.jpeg` with `object-fit: contain`.

---

## Environment Configuration

### 1. Backend (`server/.env`)

Copy `server/.env.example` to `server/.env` and fill in your credentials:

```bash
cp server/.env.example server/.env
```

Required variables:
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Cryptographically random string (minimum 32 characters; 64+ recommended)
- `FRONTEND_URL` — Allowed frontend origin(s), e.g. `http://localhost:5173`
- `WHATSAPP_BUSINESS_NUMBER` — Store owner's WhatsApp Business number with country code (e.g. `919876543210`; can also be set in Admin → Store Settings)
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` — Used only by `npm --prefix server run seed:admin`

Optional service credentials:
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (if omitted in local development, uploaded images fall back safely to `server/uploads/`).
- **Nodemailer:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (if omitted in development, email previews log to the server console).

### 2. Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` for production deployments:
- `VITE_API_URL` — Full backend API URL (e.g., `https://api.yourdomain.com/api`). In local development, Vite proxies `/api` and `/uploads` to `http://localhost:5000`.

---

## Installation & Initial Setup

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Create your initial Admin account (no public admin registration exists):**
   ```bash
   npm run seed:admin
   ```

3. **Seed initial categories, coupons, store settings, and demo thrift products:**
   ```bash
   npm run seed:products
   ```
   > Demo products are clearly tagged as `Demo Inventory` and can be edited, deactivated, or deleted anytime from `/admin/products`.

---

## Development Commands

Start the backend API (`http://localhost:5000`):
```bash
npm run dev:server
```

Start the frontend storefront & admin panel (`http://localhost:5173`):
```bash
npm run dev:frontend
```

- **Customer Storefront:** `http://localhost:5173/`
- **Admin Login:** `http://localhost:5173/admin/login`
- **Admin Dashboard:** `http://localhost:5173/admin`

---

## Testing

Run backend unit & API security tests:
```bash
npm --prefix server test
```

Build frontend for production:
```bash
npm run build
```

---

## Deployment Checklist

1. Set `NODE_ENV=production` in `server/.env`.
2. Use a fresh 64+ character `JWT_SECRET`.
3. Set `FRONTEND_URL` to your deployed frontend domain (HTTPS).
4. Configure MongoDB Atlas IP allowlist / network access and strong database user credentials.
5. Configure Cloudinary and WhatsApp Business Number in your environment / Store Settings (never commit `.env` files).
6. Deploy `frontend/dist` (e.g., Vercel / Netlify / Cloudflare Pages) and `server/` (e.g., Render / Railway / Fly.io).

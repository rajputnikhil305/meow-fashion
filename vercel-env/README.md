# Vercel Environment Variable Import Guide

This folder contains ready-to-import `.env` templates for **THE MEOW FASHION**.

> **Security Note:** Never commit filled `.env` files containing real secrets to Git. `.gitignore` ignores `vercel-env/*.env` and `vercel-import/` while keeping these `*.env.example` templates tracked safely.
> Admin credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), `PORT`, and unused Razorpay keys are intentionally excluded from Vercel environment templates — manage admin login details from MongoDB and **Admin → Admin Security**.

## Option A: Single Vercel Project (Recommended — Frontend + API Together)
Root `vercel.json` + `api/index.js` deploy both `frontend/dist` and `/api/*` together on Vercel.

1. Copy `vercel-env/fullstack.env.example` to `vercel-env/fullstack.env` locally.
2. Paste your private values from `server/.env` (`MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `SMTP_*`, `WHATSAPP_BUSINESS_NUMBER`, etc.) and update `FRONTEND_URL` to your `https://<project>.vercel.app` URL.
3. In Vercel Dashboard: **Project → Settings → Environment Variables → Import .env**, then select `vercel-env/fullstack.env`.
4. Leave Root Directory as `.` (repo root) and deploy.

## Option B: Separate Frontend & Backend Projects
- **Frontend (`frontend/` root directory):** Use `vercel-env/frontend.env.example` (`VITE_API_URL=https://your-backend.example.com/api`). `frontend/vercel.json` handles SPA routing.
- **Backend (`server/`):** Copy `vercel-env/backend.env.example` to `vercel-env/backend.env`, fill in secrets, and import into your backend host.

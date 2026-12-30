# SLHUB — Your World. Your Stories.

React + Vite frontend connected to an Express + MongoDB API.

## What is connected
- Registration and login through the Express API; login token is stored in browser local storage.
- Published stories load from MongoDB through `GET /api/articles`.
- Signed-in users can submit a story with title, category, introduction and full content.
- Community submissions are saved as `pending`; admin submissions publish immediately.
- The article reader displays the saved story content.
- Vite proxies `/api` to the local API during development. Express serves the built frontend in production.

## Requirements
- Node.js 18 or newer
- MongoDB database (local MongoDB or MongoDB Atlas)

## Configure
1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB connection string.
3. Set `JWT_SECRET` to a long, random secret (at least 32 characters).
4. Never share or upload `.env` publicly.

## Run locally
Open terminal 1:
```bash
npm install
npm run server
```
Open terminal 2:
```bash
npm run dev
```
Open the Vite URL shown in the terminal. API health check: `/api/health`.

## Production build
```bash
npm install
npm run build
npm start
```
The Express server serves the frontend build and API on the same port.

## Admin moderation
There is intentionally no public admin signup. New registrations receive the `writer` role and their articles remain pending. To promote a trusted account to admin, update that user's `role` field to `admin` in the MongoDB `users` collection using a secure database administration tool. Then sign out and sign in again to receive an admin token. Admin endpoints are `GET /api/admin/pending` and `PATCH /api/admin/articles/:id/status` with `{ "status": "published" }` or `{ "status": "rejected" }`.

## Important before public launch
This is an integrated starter, not a fully hardened production service. Add email verification, refresh-token rotation, rate limiting, stronger request validation, CSRF strategy if cookie auth is introduced, secure image storage, backups, audit logs, moderation UI, and production CORS restrictions. Likes and bookmarks are currently local UI state, not persisted to MongoDB. Do not publish database credentials or JWT secrets.

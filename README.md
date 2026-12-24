# UGC Agency Portfolio

React + Vite + Tailwind site and admin dashboard, with an Express + MongoDB API and Cloudinary media storage.
"Northframe Studio" and its copy are placeholders. Change them in Admin > Site settings.

## Run it locally
Needs Node 20.19+ (or 22.12+) and MongoDB (local or Atlas).

```bash
cd server && npm install
cp .env.example .env        # set MONGODB_URI, JWT_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
npm run seed                # first admin, categories, services, FAQs, page copy
npm run dev                 # API on :5000

cd ../client && npm install # second terminal
npm run dev                 # site on :5173, admin on :5173/admin
```

Without Cloudinary keys, development uploads are saved in `server/uploads`.

## How it is put together, step by step
1. **Database** (`server/models`): 12 collections with validation, unique slugs, timestamps and indexes.
2. **Auth** (`controllers/auth.js`, `middleware/auth.js`): bcrypt passwords, JWT in an HttpOnly SameSite=Strict cookie, logout revokes tokens, `admin` and `editor` roles.
3. **API** (`routes/index.js`): public reads, protected writes, admin lists under `/api/v1/admin/*`. `controllers/crud.js` holds the shared list/create/update/delete logic.
4. **Media** (`services/media.js`): Multer writes a temporary file, its type is checked, then it goes to Cloudinary. MongoDB stores only URLs and metadata.
5. **Public site** (`client/src/pages`): one folder per page, shared pieces in `components`.
6. **Admin** (`client/src/pages/Admin`): `config.js` describes each form, so adding a field means adding one line (and the schema field).
7. **SEO** (`services/seo.js`): in production Express injects title, description, Open Graph, canonical, JSON-LD and a heading into the HTML, and serves `/sitemap.xml` and `/robots.txt`.

## Tests
```bash
cd server && npm test       # needs MongoDB; uses and then DROPS the database ugc_agency_test
```
Never point `TEST_MONGODB_URI` at real data.

## Deploy
The Express server also serves the built React app, so deploy one service (Render, Railway, Fly.io or a VPS).

1. Create a MongoDB Atlas database and a Cloudinary account.
2. Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `SITE_URL` and `CLIENT_URL` (your https domain), the three `CLOUDINARY_*` values, and optionally `SMTP_*` and `ADMIN_EMAIL`.
3. With Docker: deploy the included `Dockerfile`. Without: build command
   `cd client && npm ci && npm run build && cd ../server && npm ci`, start command `cd server && NODE_ENV=production node server.js`.
4. Run `npm run seed` once in `server`, then remove `SEED_ADMIN_PASSWORD`.
5. Add more people with `node scripts/add-user.js email password editor`.

HTTPS is required, because the login cookie is Secure in production.

## Backup and recovery
- Database: schedule `server/scripts/backup.sh` daily, store the archives off the server, and test a restore now and then. Atlas paid tiers also offer managed backups.
- Media: enable Cloudinary's automatic backup, or keep your original video files in separate storage.
- Secrets: keep a copy of the environment variables in a password manager.

## Before launch
- Replace placeholder text, contact email and About sections.
- Add real statistics, testimonials and team members. Those sections stay hidden or empty until you do.
- Try one real video upload, one inquiry email and the map embed.
- Add a privacy policy, since the site collects inquiries and email addresses.

## Known limits
- SEO uses meta and heading injection, not full server-side rendering. For heavy blog traffic, consider Next.js or a prerender service.
- The project page is the video case-study page. There is no separate URL per video.
- Replaced or deleted **images** stay in Cloudinary. Videos are removed.
- Draft content is hidden by the API, but a media URL is viewable by anyone who has it.
- Videos pass through your server, so host upload limits and your Cloudinary plan's file-size limit both apply.
- The newsletter stores addresses and exports CSV. It does not send mail or handle unsubscribes.

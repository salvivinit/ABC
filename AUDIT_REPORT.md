# UGC Agency — Audit and Change Report

Audit date: 2026-12-27

## Scope

Inspected the uploaded archive's application source, package manifests/lockfiles, deployment-related files, backend routes/controllers/middleware/models/services, frontend source/imports, and test setup. The corrected archive excludes `.git`, `node_modules`, build output, and all `.env` files. It includes the sanitized `server/.env.example`.

## Findings and corrections

| Severity | File(s) | Finding | Correction |
|---|---|---|---|
| **Critical** | `server/.env`, `server/.env.example` | The ZIP included a populated `.env`; the tracked `.env.example` also contained real-looking credential values (Cloudinary API secret, SMTP password, seed-admin password, and JWT material). Treat these credentials as compromised. | Removed `.env` from the corrected project and replaced every example value with placeholders. The corrected ZIP omits `.git` history. **Rotate/revoke the exposed Cloudinary API secret/key, SMTP app password, JWT secret, and admin password; rotate any other credential present in the original `.env`. Remove the exposed values from remote Git history as well.** |
| **High** | `server/routes/index.js`, `server/routes/uploads.js`, `server/controllers/uploadController.js`, `server/services/cloudinaryUpload.js` | The signature route signed caller-selected `resourceType` without request validation or binding the ticket to the authenticated admin. The separate `routes/uploads.js` file was not mounted and referenced undefined `router`, `protect`, and `adminOnly` identifiers. | Added a mounted, protected uploads router, strict resource-type validation, upload rate limiting, admin-bound HS256 tickets, a fixed public-ID namespace, allowed-format signing, and `overwrite=false`. |
| **High** | `server/services/cloudinaryUpload.js`, `server/controllers/uploadController.js`, `server/models/index.js` | Ticket consumption was a standalone insert after asset verification. It was not atomic with video creation, so a database failure could burn a ticket without creating its video. There was no TTL cleanup for consumed tickets. | Added `ConsumedUploadTicket` with a unique `jti` index and TTL index. Ticket consumption, video creation, and portfolio relationship updates now run in one MongoDB transaction. Failed transactions roll back the ticket insert. Image finalization also consumes tickets transactionally. |
| **High** | `server/routes/index.js`, `client/src/components/admin/Uploaders.jsx` | Existing video and image UI still used the old Multer endpoints; the signed Cloudinary flow was not connected. Those legacy endpoints could bypass ticket verification. | Replaced frontend uploaders with signed direct-to-Cloudinary uploads and server finalization. Removed the old Multer upload routes from the API, so the old controller methods are no longer reachable over HTTP. Images, new videos, and video replacement now use the ticket flow. |
| **High** | `server/controllers/uploadController.js` | Upload tickets were not checked against the authenticated admin or constrained to the expected media type at each finalization endpoint. | The ticket `sub` must match the current admin; image/video/replacement finalizers check the required resource type. Cloudinary asset public ID, resource type, format, byte count, and HTTPS URL are verified server-side. Invalid assets are deleted when possible. |
| **High** | `server/server.js`, `server/app.js`, `server/vercel.json`, `client/vercel.json` | The backend only started a long-running listener and had no Vercel Express export/deployment configuration. | `server.js` now exports the Express app for Vercel's Express detection and starts the listener only outside Vercel. The app caches MongoDB connection initialization for warm serverless instances. Added separate Vercel configurations for the API and SPA. |
| **Medium** | `server/app.js`, `client/src/services/api.js` | The Content Security Policy did not permit browser connections to Cloudinary's upload API, which would block the new direct-upload flow. Cloudinary error responses were also not surfaced by the shared client error helper. | Added `https://api.cloudinary.com` to `connect-src` and included Cloudinary's nested error message in frontend error handling. |
| **Medium** | `server/config/env.js`, `server/controllers/auth.js`, `server/.env.example` | Production configuration did not require explicit HTTPS `CLIENT_URL`/`SITE_URL` values, and cookie SameSite policy was hard-coded. The example file had a misspelled SMTP host and personal values. | Added production environment validation, configurable `COOKIE_SAME_SITE`, and safe placeholder values. The example SMTP host is corrected to `smtp.gmail.com`. |
| **Medium** | `server/config/db.js`, `README.md`, `server/.env.example` | Atomic finalization depends on MongoDB transactions, which require a replica set; this was not adequately reflected in the local configuration/deployment instructions. | Documented the replica-set requirement and changed the local example URI to include `replicaSet=rs0`. Connection reuse and bounded connection-pool settings were added. |
| **Medium** | `server/tests/api.test.js` | Existing tests expected the legacy Multer upload endpoints and did not cover the new ticket boundary. | Updated tests to assert that old upload endpoints are disabled, upload signing requires authentication, invalid resource types/tokens and expired/foreign-admin tickets are rejected, and existing video relationship CRUD still works. These tests could not be run without MongoDB. |

## Files changed

- `README.md`
- `.dockerignore`
- `client/vercel.json`
- `client/src/components/admin/Uploaders.jsx`
- `client/src/services/api.js`
- `server/.env.example`
- `server/app.js`
- `server/config/db.js`
- `server/config/env.js`
- `server/controllers/auth.js`
- `server/controllers/uploadController.js`
- `server/models/index.js`
- `server/routes/index.js`
- `server/routes/uploads.js`
- `server/server.js`
- `server/services/cloudinaryUpload.js`
- `server/tests/api.test.js`
- `server/vercel.json`

## Verification results

### Passed
- `node --check` across backend JavaScript files.
- Frontend JavaScript/JSX parser check across 33 source files.
- Relative frontend import-resolution check across 33 source files.
- Express app import smoke test.
- Vercel Express default-export smoke test (`VERCEL=1`).
- Health endpoint HTTP smoke test.
- JSON parsing of both Vercel configuration files.

### Blocked / not completed
- `npm test` / `node tests/api.test.js`: blocked because no MongoDB server was available at `127.0.0.1:27017` (`ECONNREFUSED`). No integration test result is claimed.
- `npm run build`: could not complete in this environment. The supplied `node_modules` tree contained a Windows Rolldown native binding but not the Linux binding required by this runtime. A clean `npm ci` attempt timed out before dependency installation completed. The lockfile does declare the Linux optional binding; rerun `npm ci` in a network-enabled Linux environment and then `npm run build`.
- Live Cloudinary upload, asset verification, replacement, deletion, and real concurrent transaction tests were not run because no live Cloudinary credentials or MongoDB replica set were available.
- No Vercel deployment was created or tested.

## Remaining limitations / deployment gates

1. **Credential rotation is mandatory before deployment.** Updating the template does not revoke the original credentials. Rotate the exposed secrets and rewrite/remove the leaked values from any remote Git history.
2. MongoDB must be a replica set (MongoDB Atlas is suitable) for transactional upload finalization. A standalone local MongoDB server will not support this feature.
3. The server verifies maximum file size after Cloudinary receives the upload. Rejected oversized assets are deleted where possible, but an interrupted or abandoned upload may leave an unreferenced Cloudinary asset. Existing image fields store URLs rather than Cloudinary public IDs, so safe automated cleanup of every old image cannot be guaranteed without a content migration/reference inventory.
4. Replaced/deleted video assets are removed through the existing media service. Existing image assets are not automatically deleted when their URL is removed from content.
5. The split Vercel deployment serves the frontend as a static SPA. The Express HTML/meta injection in `server/services/seo.js` only runs when Express also serves `client/dist` (as in the included Docker deployment); it is not automatically applied to the separately hosted Vercel frontend. If per-page crawler metadata is essential, use the included single-server Docker deployment or add a prerender/SSR layer.
6. Use custom frontend/API domains on the same parent domain (for example `www.example.com` and `api.example.com`) with `COOKIE_SAME_SITE=strict`. Set `CLIENT_URL` to the exact frontend origin and `VITE_API_URL` to the API's `/api/v1` URL.

## Vercel environment variables

API project (Root Directory: `server`):
- `NODE_ENV`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `SITE_URL`
- `COOKIE_SAME_SITE`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `MAX_VIDEO_MB` (optional)
- `MAX_IMAGE_MB` (optional)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_EMAIL` (optional email notifications)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (temporary only when running the seed script; remove afterward)

Frontend project (Root Directory: `client`):
- `VITE_API_URL=https://api.example.com/api/v1`

Do not put any server secret in a `VITE_*` variable.

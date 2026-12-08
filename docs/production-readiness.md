# DASI production readiness

Do not deploy until the checklist below is complete. This file does not contain secrets. Do not copy production secrets into local `.env` files.

## Render placement

Create three Render services. Set variables in the Render Dashboard (or Blueprint) for that service. Never put secrets in git.

| Service | Type | Build | Start |
| --- | --- | --- | --- |
| API | Paid Web Service (`backend/`) | `npm ci && npm run build` | `npm start` |

TypeScript and the `@types` packages used by `src/` are listed under `dependencies` so `NODE_ENV=production` `npm ci` still has them when `tsc` runs. ESLint, Vitest, and other toolchain packages stay in `devDependencies`.
| Student site | Static Site (`frontend/`) | `npm ci && npm run build` | Publish `frontend/dist` |
| Super Admin | Static Site (`super-admin/`) | `npm ci && npm run build` | Publish `super-admin/dist` |

Health check: `GET /api/health`. HTTPS terminates at Render. The API must not serve public PDF files. JSON request bodies are limited to **1 MB**. PDF uploads remain **15 MB** via Multer.

**Runtime vs build-time:** Backend `process.env` is read when Node starts (`npm start`). Frontend `VITE_*` values are **inlined at `vite build`**. Changing a `VITE_*` variable after a static deploy has no effect until you rebuild.

Generate JWT secrets on a trusted machine and paste them only into Render. Do not echo them into logs or chat:

```bash
openssl rand -base64 48
openssl rand -base64 48
```

Use the two outputs as `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. They must differ.

## Backend (Render Web Service → Environment)

Required at runtime:

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Leave to Render, or `10000` if the service requires an explicit port. The app reads `PORT`. |
| `MONGODB_URI` | Atlas URI whose database path is **only** `dasi_lms` |
| `JWT_ACCESS_SECRET` | 32+ random characters, not a placeholder |
| `JWT_REFRESH_SECRET` | Different 32+ random characters, not a placeholder |
| `JWT_ACCESS_EXPIRES_IN` | `15m` (optional; this default is in code) |
| `JWT_REFRESH_EXPIRES_IN` | `7d` (optional) |
| `COOKIE_SECURE` | `true` |
| `CORS_ORIGIN` | Exact HTTPS student origin and exact HTTPS Super Admin origin, comma-separated, no trailing slashes unless the live origin uses them |
| `TRUST_PROXY` | `1` on Render (one reverse proxy). Leave unset on a machine with no proxy. |
| `MATERIAL_STORAGE_DIR` | Persistent **private** disk mount, for example `/var/data/dasi/materials`. Attach a Render Disk. This path is not a web root. |
| `BCRYPT_SALT_ROUNDS` | `12` (optional; default 12) |
| `MPESA_MANUAL_RECIPIENT` | `+254715238217` (also saved in Super Admin settings) |
| `PUBLIC_APP_URL` | HTTPS student origin (password-reset links; read by SMTP code, not the Zod schema) |

Leave unset until needed:

| Variable | Rule |
| --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Only after a mail provider exists. Delivery is not claimed without provider acceptance. |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`, `MPESA_CALLBACK_URL`, `MPESA_ENV` | **Keep unset.** Daraja stays disabled until Safaricom query verification exists. Incomplete Daraja credentials never enable live STK. |
| `BOOTSTRAP_SUPER_ADMIN_*` | One-time local bootstrap only. Do not set on the production Web Service after the Super Admin account exists. |
| `GOOGLE_MEET_CLIENT_ID`, `GOOGLE_MEET_CLIENT_SECRET` | Optional; unused until Meet integration is configured. |

Startup (`backend/src/config/env.ts`) **refuses** to start when:

- `NODE_ENV` is not `production` while Mongo is not localhost
- JWT secrets are placeholders (`dev_`, `change_me`, `placeholder`, `example`, `your_`)
- Access and refresh secrets are equal
- `COOKIE_SECURE` is not true in production
- CORS origins are empty, not HTTPS, or only localhost

Test payment completion (`env.mpesa.testMode`) is true only when `NODE_ENV=test` **and** the Mongo URI is localhost/`127.0.0.1`. Production Atlas never enables it.

Refresh cookie: `dasi_refresh_token`, HTTP-only, `SameSite=Lax`, path `/api/auth`, `Secure` when `COOKIE_SECURE` is true. Student and Super Admin origins must be HTTPS so the cookie is sent. Refresh issues new access tokens only for **active** accounts.

Public `register-and-pay` is limited to 10 attempts per IP per 15 minutes. Transaction-reference submit is limited to 20 per IP per 15 minutes.

## Student frontend (Render Static Site → Build environment)

Build-time only:

| Variable | Production value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<api-host>/api` |
| `VITE_SUPER_ADMIN_APP_URL` | `https://<super-admin-host>` |
| `VITE_APP_NAME` | Optional. Present in `.env.example` but **unused**. Brand text is `frontend/src/utils/constants.ts`. |
| `VITE_PUBLIC_APP_URL` | Optional; student app defaults exist in code. Prefer omitting secrets; this is a public URL only. |

Do not put JWT secrets, Mongo URIs, SMTP passwords, or M-Pesa keys in any `VITE_*` variable. Those strings are shipped to the browser.

## Super Admin frontend (Render Static Site → Build environment)

Build-time only:

| Variable | Production value |
| --- | --- |
| `VITE_API_BASE_URL` | `https://<api-host>/api` |
| `VITE_PUBLIC_APP_URL` | `https://<student-host>` |
| `VITE_APP_NAME` | Optional and unused; brand is `super-admin/src/utils/constants.ts`. |

## Atlas

See `docs/atlas-backup.md`. Restrict network access to the production API host (and a temporary operator IP). Database user: `dasi_lms` only. Snapshot or `mongodump` **before** first production deploy. Restore only into an isolated project or `dasi_lms_restore_check`. Never restore over live `dasi_lms`.

The unique sparse index on `Payment.transactionReference` is created by Mongoose on connect. Apply it only after confirming there are no duplicate stored references.

## Remaining blockers

- Generate production JWT secrets on a trusted machine; do not reuse local development placeholders
- Confirm Atlas backup restore in an isolated environment (not done from this workstation; IP not allowlisted)
- Confirm Atlas IP allowlisting for the Render outbound addresses
- Attach a persistent disk for `MATERIAL_STORAGE_DIR`
- Save the M-Pesa recipient in Super Admin settings after confirming the number can receive Send Money
- Configure SMTP before claiming email delivery
- Do not enable Daraja until Safaricom query verification exists
- Do not deploy, commit, or push until the owner requests it

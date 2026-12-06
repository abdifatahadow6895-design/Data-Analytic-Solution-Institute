# Production launch notes

The host-by-host steps are in [deployment-plan.md](./deployment-plan.md).

These steps prepare the existing DASI LMS. They do not change course prices, payments, or student records. Do not print secrets into logs, chat, or Git.

## Configuration checklist

Set these on the API host before `NODE_ENV=production`. The current development file is not a production configuration.

| Variable | Required production value | Current development file |
| --- | --- | --- |
| `NODE_ENV` | `production` | `development` |
| `JWT_ACCESS_SECRET` | New random secret, at least 32 characters, not a development placeholder, different from the refresh secret | Development placeholder. Do not copy it. |
| `JWT_REFRESH_SECRET` | A second, different random secret | Development placeholder. Do not copy it. |
| `COOKIE_SECURE` | `true` | `false` (correct only for local HTTP) |
| `CORS_ORIGIN` | Exact HTTPS origins of the student site and the Super Admin site, comma-separated, no spaces required | `http://localhost:5173,http://localhost:5175` |
| `MATERIAL_STORAGE_DIR` | Absolute directory on a volume that survives restarts and deploys, not a public web root | Unset. API uses `backend/storage/materials` on the machine that starts it. |
| `MONGODB_URI` | Atlas URI whose database path is `dasi_lms` | Already targets `dasi_lms`. Do not point it at any other institution. |

Production startup exits before listening if a JWT secret looks like a placeholder (`dev_`, `change_me`, `changeme`, `placeholder`, `example`, `your_`), if the two JWT secrets match, if `COOKIE_SECURE` is not `true`, or if every CORS origin is localhost or `127.0.0.1`.

## Secrets

Generate two different secrets. Do not reuse the development values and do not commit them.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Run that command twice. Put the first result in `JWT_ACCESS_SECRET` and the second in `JWT_REFRESH_SECRET`.

When `NODE_ENV=production`, the API refuses to start if either secret looks like a development placeholder, if the two secrets are identical, if `COOKIE_SECURE` is not `true`, or if `CORS_ORIGIN` only lists localhost.

## Cookies and browsers

Keep refresh tokens HTTP-only. In production set:

```bash
COOKIE_SECURE=true
CORS_ORIGIN=https://your-student-site,https://your-super-admin-site
```

The cookie path stays `/api/auth`. Both frontends must be served over HTTPS and listed exactly in `CORS_ORIGIN`.

## PDF files

Private PDFs are not served as static files. Set a directory that survives restarts and deploys, then mount it on the API host:

```bash
MATERIAL_STORAGE_DIR=/var/lib/dasi/materials
```

If that variable is omitted, files stay in `backend/storage/materials` on the API machine. Copy that directory when moving servers. Do not put it on a public web root.

## Database

`MONGODB_URI` must name the DASI database `dasi_lms` on the DASI Atlas cluster. Do not point it at any other institution's database.

## Payments

Manual M-Pesa verification stays in place until Safaricom Daraja credentials and a public callback URL are configured. Do not treat a submitted reference as a successful payment by itself.

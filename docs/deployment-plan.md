# DASI LMS deployment plan

This plan covers the three applications already in the repository. There is no Dockerfile, compose file, or CI workflow. Nothing here changes Atlas data, course prices, or secrets.

Applications:

| App | Directory | Local port | Production process |
| --- | --- | --- | --- |
| Student website | `frontend/` | 5173 | Static files from `frontend/dist` |
| Super Admin website | `super-admin/` | 5175 | Static files from `super-admin/dist` |
| API | `backend/` | 5000 | `node dist/server.js` after `npm run build` |

Vite inlines `VITE_*` values at build time. Set them before `npm run build`. Changing the API URL later requires a new frontend build.

Both sites are single-page apps. The web server must serve `index.html` for client routes such as `/courses` and `/super-admin/payments`.

## 1. Backend API

Build and start from `backend/`:

```bash
npm ci
npm run build
npm start
```

`npm start` runs `node dist/server.js`. The process must stay up. Use the host’s process manager. Do not commit `.env`.

Required production variables:

| Variable | Rule |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Port the process listens on. Put TLS in front of it. |
| `MONGODB_URI` | Atlas URI whose database name is `dasi_lms` on the DASI cluster. Refuse any URI that points at another institution. |
| `JWT_ACCESS_SECRET` | Unique random secret, at least 32 characters, not a development placeholder. |
| `JWT_REFRESH_SECRET` | A second secret, different from the access secret. |
| `COOKIE_SECURE` | `true` |
| `CORS_ORIGIN` | Exact HTTPS origins of the student site and the Super Admin site, comma-separated. |
| `MATERIAL_STORAGE_DIR` | Absolute private directory that survives deploys. |

Optional, with safe defaults:

| Variable | Default |
| --- | --- |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `BCRYPT_SALT_ROUNDS` | `12` |
| `MPESA_MANUAL_RECIPIENT` | Unset until the institution confirms a number that begins with 15 |
| `MPESA_ENV` | `sandbox` |

Leave Daraja variables unset until a public callback URL exists. Live STK is enabled only when `NODE_ENV=production` and consumer key, consumer secret, passkey, shortcode, and callback URL are all set.

Generate secrets on the server. Do not paste them into Git or chat:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Run that twice. Production startup exits if either JWT secret looks like a placeholder (`dev_`, `change_me`, `changeme`, `placeholder`, `example`, `your_`), if the two secrets match, if `COOKIE_SECURE` is not `true`, or if every CORS origin is localhost or `127.0.0.1`.

## 2. Student website

Build from `frontend/` with production values:

```bash
VITE_API_BASE_URL=https://api.example.com/api \
VITE_APP_NAME="Data Analytic Solution Institute" \
VITE_SUPER_ADMIN_APP_URL=https://admin.example.com \
npm ci
npm run build
```

Publish `frontend/dist` over HTTPS. `VITE_API_BASE_URL` must include the `/api` suffix. `VITE_SUPER_ADMIN_APP_URL` is where staff are sent for the Super Admin login. It is not a secret.

The dev server proxies `/api` to `localhost:5000`. That proxy is not used by the production build. The browser calls `VITE_API_BASE_URL` directly.

## 3. Super Admin website

Build from `super-admin/`:

```bash
VITE_API_BASE_URL=https://api.example.com/api \
VITE_APP_NAME="Data Analytic Solution Institute" \
VITE_PUBLIC_APP_URL=https://students.example.com \
npm ci
npm run build
```

Publish `super-admin/dist` on its own HTTPS origin. `VITE_PUBLIC_APP_URL` is the student site, used for links back to the public app.

Do not expose this origin in public marketing if you can avoid it. It still needs to be listed in `CORS_ORIGIN` because the browser calls the API from that origin.

## 4. First Super Admin

Do this only after the API is using the production environment and can reach `dasi_lms`. Do not commit the password. The script refuses to run if a `super_admin` user already exists, and it does not print the password.

On the API host, from `backend/`:

```bash
BOOTSTRAP_SUPER_ADMIN_EMAIL='person@your-domain' \
BOOTSTRAP_SUPER_ADMIN_PASSWORD='a unique password of at least 12 characters' \
BOOTSTRAP_SUPER_ADMIN_FULL_NAME='Full Name' \
npm run bootstrap:super-admin
```

Then remove those three variables from the shell and from any env file. Sign in on the Super Admin site with that email and password. Atlas currently has one student and no Super Admin. This command was not run during planning.

Do not run `npm run migrate:remove-admin-role`.

## 5. Private PDF storage

Uploads are held in memory by Multer (15 MB, PDF only) and written under `MATERIAL_STORAGE_DIR`. Stored names look like 32 hex characters plus `.pdf`. The API does not serve that directory as static files. Download is `GET /api/learning/materials/:id/file` for an authorized user, and unpublished files stay hidden.

On boot the API creates the directory if needed and checks that it is writable. If `MATERIAL_STORAGE_DIR` is unset, files go to `backend/storage/materials` on that machine. That path is gitignored. The development copy currently has four PDFs. Copy that directory to the production path before go-live. Do not delete the originals until a download from the new path succeeds.

Example:

```bash
MATERIAL_STORAGE_DIR=/var/lib/dasi/materials
```

The volume must remain mounted across restarts and deploys. Do not place it under the public web root.

## 6. HTTPS, CORS, cookies, JWT, Atlas

Serve all three origins with HTTPS. The API should sit behind TLS. `trust proxy` is already set so secure cookies work behind one reverse proxy.

`CORS_ORIGIN` must be the exact browser origins, for example `https://students.example.com,https://admin.example.com`. No wildcard. Credentials are enabled. A missing or localhost-only list blocks production startup.

The refresh token cookie is `dasi_refresh_token`, HTTP-only, `SameSite=Lax`, `Secure` in production, path `/api/auth`. Access tokens stay in memory and are sent as `Authorization: Bearer`.

`SameSite=Lax` is sent on requests between subdomains of the same site, such as `students.example.com` and `api.example.com`. It is not sent when the website and the API are different sites, such as a Netlify host calling an onrender.com API. Put the API and both websites under one parent domain, or refresh login will fail. Do not switch the cookie to `SameSite=None` unless that cross-site layout is an explicit decision.

In Atlas, open Network Access for the API server’s public IP only. Do not use `0.0.0.0/0` unless the host has no stable address. The URI must select database `dasi_lms`. Do not add or use any other institution’s cluster.

## 7. Manual M-Pesa

Until Daraja credentials exist, students pay by M-Pesa Send Money to the confirmed recipient. See `docs/email-and-package.md`. No recipient number is shown until that value is configured.

1. The student registers at `/register-and-pay` and selects courses that already have a monthly price of at least 1. The API computes the total. A price of 0 returns 400 and does not create a payment.
2. The payment is stored as `pending` and `manual`. Course access stays closed.
3. The student sends the money, then submits the M-Pesa transaction reference. A reference already used on another payment is rejected.
4. Super Admin opens Payments, matches the reference to a statement, and verifies or rejects.
5. Verify sets the payment to success, records who verified it, and opens a monthly subscription for one calendar month. An early renewal extends the existing expiry. An already active one-time enrolment is not rewritten and is not charged again.
6. Reject marks the payment rejected and leaves pending access unpaid.

Do not verify the existing pending payment unless that reference is on a real statement. A submitted reference alone is not proof of payment.

## 8. Prices and the public catalogue

The official courses are Advanced Excel, KoboToolbox, SPSS, Tableau, SQL, and Power BI. The landing page and `/courses` load them from `GET /api/courses`. The displayed fee is `monthlyPriceKes` when it is at least 1. Otherwise the page says “Monthly price not yet announced”. The old static KSh 5,000 figure has been removed from the public pages.

Catalogue sync inserts a missing official course only. It does not change an existing course’s price, billing model, or text. All six Atlas courses are still published with monthly price 0, so checkout stays closed until Super Admin saves a confirmed price on the Courses screen. Do not invent that amount.

## 9. Browser acceptance

Use a new test student. Do not delete the existing student. Do not mark the existing pending payment successful.

1. Open the student site over HTTPS. The home page lists the six official courses and does not show KSh 5,000. With prices still at 0, each card says the monthly price is not yet announced.
2. Open `/courses` and one course page. The same message appears. Register Now does not create a payment.
3. Sign in to Super Admin after bootstrap. Set a monthly price only when the institution has confirmed the amount. Reload the public course card and confirm that amount, shown per month.
4. Register a labelled test student for one course and then for two. The total matches the sum of new courses only.
5. Submit an M-Pesa reference for that test payment. It stays pending. The existing pending payment is still pending.
6. Verify only the test payment after it appears on a statement. The test student can open those courses. A student without that subscription cannot.
7. Upload a PDF, confirm an anonymous browser cannot download it, then download it as the enrolled student.
8. Create a live session. The meeting URL is absent from the student list and appears only from Join for an authorized student inside the join window.
9. Publish an assignment and a quiz, submit them as the student, and issue a certificate only after the course requirements are met.
10. Confirm refresh still works after an access-token expiry: stay on the site, trigger an API call, and confirm you are not logged out. This fails if the cookie is cross-site.

## 10. Decisions still required

- The three HTTPS hostnames, and confirmation they share one parent domain.
- The API server’s public IP for Atlas Network Access.
- The real monthly price for each course.
- The person who will own the first Super Admin account.
- Where `/var/lib/dasi/materials` (or another private path) will live, and when the four existing PDFs will be copied.
- Whether Daraja stays off for launch. The plan assumes it stays off.

## 11. Next steps, in order

1. Choose hostnames and TLS.
2. Put production env vars on the API host. Do not copy the development JWT secrets.
3. Allow the API host in Atlas Network Access for `dasi_lms` only.
4. Create the private PDF directory, copy the existing files, set `MATERIAL_STORAGE_DIR`.
5. Build and start the API. Confirm it listens and that a production boot with the old placeholders is rejected.
6. Build both frontends with the production `VITE_*` values and publish them.
7. Run the Super Admin bootstrap once, then remove the bootstrap variables.
8. Walk the browser checklist. Enter prices only after they are confirmed. Leave the existing pending payment pending.

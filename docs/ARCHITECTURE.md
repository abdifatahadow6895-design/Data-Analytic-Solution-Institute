# System Architecture

**Project:** Data Analytic Solution Institute LMS  
**Last updated:** 2026-11-15

---

## 1. High-level overview

The platform is a **monorepo** with two independently deployable applications:

```
data-analytic-solution-institute/
├── frontend/     # React + TypeScript + Vite SPA
├── backend/      # Node.js + Express + TypeScript API
└── docs/         # Product & technical documentation
```

```
┌─────────────┐      HTTPS/JSON       ┌─────────────┐
│  Frontend   │ ◄──────────────────► │   Backend   │
│  React SPA  │      /api/*           │  Express    │
└─────────────┘                       └──────┬──────┘
                                             │
                                             ▼
                                      ┌─────────────┐
                                      │   MongoDB   │
                                      │  (Mongoose) │
                                      └─────────────┘
```

---

## 2. Role model

Canonical stored values (JWT / database):

| Display | Value | Authority |
|---------|-------|-----------|
| **SUPER_ADMIN** | `super_admin` | Highest platform authority |
| **ADMIN** | `admin` | Operational institutional management |
| **TEACHER** | `teacher` | Authorized course teaching |
| **STUDENT** | `student` | Learning, payments, subscriptions |

### Super Admin vs Admin

| Concern | Super Admin (`/super-admin/*`) | Admin (`/admin/*`) |
|---------|--------------------------------|--------------------|
| Purpose | Platform control plane | Day-to-day institutional ops |
| Administrators | Create / govern Admin accounts | Does **not** manage Super Admin or Admin governance |
| Roles & permissions | Owns role/permission policy | Operates within assigned permissions |
| System monitoring | Full system health | Operational metrics / reports |
| Branding | Institution-wide branding | Limited operational branding settings |
| Courses / payments | Platform-wide oversight | Operational management |
| Frontend | Separate layout + nav (`super_admin` variant) | Separate layout + nav (`admin` variant) |
| Backend | `authorize('super_admin')` required | `authorize('admin')` (or explicit allow-lists) |

**Critical:** Hiding Super Admin UI in the frontend is **not** security. Every Super Admin API must enforce `SUPER_ADMIN` on the backend.

---

## 3. Frontend architecture

### 3.1 Stack

- React.js + TypeScript
- Vite build tooling
- Tailwind CSS (design tokens for brand colors)
- React Router DOM
- Axios HTTP client
- Lucide React icons

### 3.2 Folder responsibilities

| Folder | Purpose |
|--------|---------|
| `src/assets/` | Static images, fonts, media |
| `src/components/` | Shared reusable UI (`common`, `layout`, `ui`, `auth`, `dashboard`) |
| `src/pages/public/` | Public marketing pages |
| `src/pages/auth/` | Login / registration |
| `src/pages/super-admin/` | **Separate** Super Admin experience |
| `src/pages/admin/` | Operational Admin console |
| `src/pages/teacher/` | Teacher workspace |
| `src/pages/student/` | Student portal |
| `src/features/` | Domain feature modules (auth, courses, payments, …) |
| `src/hooks/` | Shared React hooks |
| `src/services/` | API client and shared HTTP helpers |
| `src/context/` | React context providers (auth, theme, etc.) |
| `src/types/` | Shared TypeScript types |
| `src/utils/` | Constants, role helpers, navigation configs |
| `src/routes/` | Route tree and guards |

### 3.3 Dashboard route namespaces

| Role | Namespace | Home |
|------|-----------|------|
| Super Admin | `/super-admin/*` | `/super-admin/dashboard` |
| Admin | `/admin/*` | `/admin` |
| Teacher | `/teacher/*` | `/teacher` |
| Student | `/student/*` | `/student` |

### 3.4 Super Admin routes

- `/super-admin/dashboard`
- `/super-admin/administrators`
- `/super-admin/teachers`
- `/super-admin/students`
- `/super-admin/courses`
- `/super-admin/payments`
- `/super-admin/subscriptions`
- `/super-admin/branding`
- `/super-admin/settings`
- `/super-admin/reports`
- `/super-admin/audit-logs`
- `/super-admin/roles`
- `/super-admin/monitoring`

### 3.5 Shared UI (do not duplicate)

Super Admin, Admin, Teacher, and Student reuse:

- `DashboardShell`, `Sidebar`, `Topbar`
- `PageHeader`, `StatCard`, `EmptyState`, `Badge`, `DashboardPage`
- `ProtectedRoute` + `AuthProvider`

Each role supplies its own **navigation config** and **layout variant** only.

---

## 4. Backend architecture

### 4.1 Stack

- Node.js + Express.js + TypeScript
- MongoDB + Mongoose
- JWT authentication (planned)
- bcrypt password hashing (planned)
- Zod request validation
- Helmet, CORS, Morgan for baseline security and logging

### 4.2 Layered design

| Layer | Responsibility |
|-------|----------------|
| **Routes** | Define HTTP endpoints and wire middleware |
| **Controllers** | Parse requests, call services, shape responses |
| **Services** | Business logic and orchestration |
| **Models** | Mongoose schemas and persistence |
| **Validators** | Zod schemas for incoming payloads |
| **Middleware** | Auth, authorization, error handling |
| **Jobs** | Background / scheduled work (subscription expiry, etc.) |
| **Config** | Environment and database setup |
| **Utils / Types** | Shared helpers and TypeScript contracts |

Placeholder Super Admin modules live under:

- `backend/src/controllers/super-admin/`
- `backend/src/routes/super-admin/`
- `backend/src/services/super-admin/`

### 4.3 Authorization pattern (planned)

```ts
router.use(authenticate);
router.use(authorize('super_admin')); // Super Admin only
```

Admin routes must never accept `super_admin` UI presence as proof of access. Prefer explicit allow-lists per endpoint.

---

## 5. Security principles

- Never hardcode database credentials or JWT secrets
- Use `.env` locally; commit only `.env.example`
- Four distinct roles with backend RBAC
- Super Admin permissions enforced server-side via `authenticate` + `authorize('super_admin')`
- Access tokens: short-lived JWT in memory (Authorization Bearer)
- Refresh tokens: HTTP-only cookie (`dasi_refresh_token`), rotated and revocable
- Public registration is student-only; role self-assignment is rejected with 403
- Super Admin is provisioned only via one-time `npm run bootstrap:super-admin`
- Subscription checks gate protected course content
- Helmet + CORS (`credentials: true`) configured at the application boundary

### Auth API (Milestone 02)

| Method | Path | Access |
|--------|------|--------|
| POST | `/api/auth/register` | Public (student only) |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/refresh` | Refresh cookie |
| POST | `/api/auth/logout` | Cookie / optional access token |
| GET | `/api/auth/me` | Authenticated |
| GET | `/api/super-admin/dashboard` | `super_admin` only |

---

## 6. External integrations (planned)

| Integration | Purpose |
|-------------|---------|
| **M-Pesa** | Student course subscription payments |
| **Google Meet** | Live class scheduling / join links |

---

## 7. Development workflow

1. Run frontend and backend in separate terminals
2. Frontend proxies `/api` to `http://localhost:5000` in development
3. Implement features vertically (validator → service → controller → route → UI)
4. Keep documentation updated as entities and APIs evolve

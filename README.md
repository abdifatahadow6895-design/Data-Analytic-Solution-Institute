# Data Analytic Solution Institute — LMS

**Slogan:** Turning Data into Insight & Delivering Impact

## Architecture (exact)

```
DATA-ANALYTIC-SOLUTION-INSTITUTE/
├── frontend/       Public website + Student portal + Teacher portal (:5173)
├── backend/        ONE shared Express + MongoDB API (:5000)
├── super-admin/    Single management console (Admin + Super Admin) (:5175)
├── docs/
└── README.md
```

There is **no** separate `user/`, `admin/`, or second backend.

## Applications

| Folder | Port | Contents |
|--------|------|----------|
| `frontend` | 5173 | Homepage, About, Courses, Contact, Registration, Student & Teacher dashboards |
| `backend` | 5000 | Auth, models, management APIs, shared services |
| `super-admin` | 5175 | Consolidated management console for Admin and Super Admin |

## Start commands

```bash
# Shared API
cd backend && npm install && npm run dev

# Public + Student + Teacher
cd frontend && npm install && npm run dev

# Management console
cd super-admin && npm install && npm run dev
```

- Public / learning: http://localhost:5173  
- Management portal: http://localhost:5175/auth/login  

## Roles

- **Student / Teacher** → `frontend` (`/student`, `/teacher`)
- **Admin / Super Admin** → `super-admin` (`/super-admin/*`) — one management application
- Super Admin retains elevated controls (Roles & Permissions, System Management)
- The `admin` database role is preserved; legacy `/admin/*` paths redirect into `/super-admin/*`

## Safety

- Do not use Mubarak Secondary School files, databases, or env.
- Do not commit `.env` files.
- Demonstration data is labelled in the UI where APIs are not live.
# data-analytic-institution

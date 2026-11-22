# Data Analytic Solution Institute — LMS

**Slogan:** Turning Data into Insight & Delivering Impact

## Architecture (exact)

```
DATA-ANALYTIC-SOLUTION-INSTITUTE/
├── frontend/       Public website + Student portal + Teacher portal (:5173)
├── backend/        ONE shared Express + MongoDB API (:5000)
├── super-admin/    Sole management dashboard — Super Admin only (:5175)
├── docs/
└── README.md
```

There is **no** separate `user/`, `admin/`, or second backend.

## Applications

| Folder | Port | Contents |
|--------|------|----------|
| `frontend` | 5173 | Homepage, About, Courses, Contact, Registration, Student & Teacher dashboards |
| `backend` | 5000 | Auth, models, management APIs, shared services |
| `super-admin` | 5175 | Sole management console for Super Admin |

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
- Super Admin portal: http://localhost:5175/auth/login  

## Roles

Only three roles exist:

- **Student** → `frontend` (`/student`)
- **Teacher** → `frontend` (`/teacher`)
- **Super Admin** → `super-admin` (`/super-admin/*`) — sole management authority

There is **no** `admin` role.

If a legacy Admin account still exists in the database, run:

```bash
cd backend && npm run migrate:remove-admin-role
```

That suspends those accounts and remaps them off `admin` without deleting records.

## Safety

- Do not use Mubarak Secondary School files, databases, or env.
- Do not commit `.env` files.
- Demonstration data is labelled in the UI where APIs are not live.

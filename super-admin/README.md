# DASI LMS — Super Admin frontend

Sole management UI for the institute. Uses the **root** `backend/` API (`http://localhost:5000/api`).

Only the `super_admin` role may sign in here.

## Start

```bash
cd ../backend && npm run dev
cd ../super-admin && npm install && npm run dev
```

Open http://localhost:5175/auth/login

- Super Admin console: `/super-admin/*`

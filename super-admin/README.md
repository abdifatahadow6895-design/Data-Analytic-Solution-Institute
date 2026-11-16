# DASI LMS — Super Admin / Admin frontend

Separate administrative UI only. Uses the **root** `backend/` API (`http://localhost:5000/api`).

## Start

```bash
cd ../backend && npm run dev
cd ../super-admin && npm install && npm run dev
```

Open http://localhost:5175/auth/login

- Super Admin: `/super-admin/*`
- Admin: `/admin/*`

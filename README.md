# User Management System

A full-stack application for account administration, role-based access, and password recovery.

**[Live application](https://frontend-user-management-drab.vercel.app)** · **[API documentation](https://user-management-jedv.onrender.com/api-docs/)** · **[Frontend source code](https://github.com/Sumitkumar-dev01/Frontend_user_management/tree/main/user_management)**

## What the application does

| Role | Capabilities |
| --- | --- |
| **Super admin** | Create, view, update, and deactivate administrators. |
| **Admin** | Create, view, update, and deactivate regular users. |
| **User** | Register, sign in, sign out, and view their account. |

Public registration creates a regular user. Admin and super-admin dashboards are available to accounts with the corresponding permissions.

## Engineering highlights

- **Database-backed access control.** Express checks the account’s role and permissions from PostgreSQL before serving protected data or accepting a management action.
- **Cookie-based sessions.** The API issues a 15-minute access JWT and a rotating refresh token. PostgreSQL stores refresh-token hashes and records session revocation.
- **Server-side pagination.** The API applies search, status filters, and sorting before returning the requested page and total count.
- **Redis login cache and rate limiting.** Redis caches a signed proof of a successful password check for 60 seconds. PostgreSQL still verifies current account state before issuing a session. The login limiter tracks failed attempts per IP within each API process.
- **Asynchronous password recovery.** BullMQ queues reset requests, a separate SMTP worker sends the email, and the API accepts a single-use token for 15 minutes.

**Backend stack** · Node.js, TypeScript, Express, PostgreSQL, Prisma, Redis, BullMQ, Zod, Swagger

## Deployment

| Component | Hosting |
| --- | --- |
| React frontend | Vercel |
| Express API | Render |
| PostgreSQL | Neon |
| Redis | Upstash |

Password-reset email delivery requires the standalone SMTP worker to be running against the same hosted queue and database. The public API can accept a reset request while that worker is offline. The Render free instance may take longer to respond after inactivity.

```mermaid
flowchart LR
    Browser[React on Vercel] --> API[Express on Render]
    API --> DB[(Neon PostgreSQL)]
    API --> Redis[(Upstash Redis)]
    Redis --> Worker[Password reset worker]
    Worker --> DB
    Worker --> SMTP[Email provider]
```

## API overview

Routes start with `/api/v1`.

| Area | Routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout` |
| Password recovery | `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Administrator management | `GET /admins`, `GET /admins/:id`, `POST /admins`, `PATCH /admins/:id`, `DELETE /admins/:id` |
| User management | `GET /users`, `POST /users`, `PATCH /users/:id`, `DELETE /users/:id` |
| Health | `GET /ping/health` |

## Run locally

Use Node.js 22.12+ or 24, npm, and PostgreSQL. Create a local `.env` from `.env.example`. Set `PORT=3000`, `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=development`, and `FRONTEND_URL=http://localhost:5173`. Configure `REDIS_URL` for login caching and `QUEUE_REDIS_URL` for the reset queue when testing those features.

```powershell
npm ci
npx prisma migrate deploy --config src/prisma7.config.ts
npx prisma generate --config src/prisma7.config.ts
npm run create:super-admin
npm run dev
```

The super-admin command prompts for the account details. To send reset email locally, configure `SMTP_*` and `RESET_PASSWORD_URL` in your environment, then run `npm run worker:password-reset` in a separate terminal. Use `npm run typecheck` to check the backend TypeScript.

# User Management System · Backend

**A TypeScript API for account management, role-based access, and password recovery.**

[Frontend repository](https://github.com/Sumitkumar-dev01/Frontend_user_management) · [Local API docs](http://localhost:3000/api-docs)

## Project overview

The system supports three account types. Regular users can register, sign in, and recover their password. Administrators manage regular user accounts, and super admins manage administrators. PostgreSQL stores account records and role permissions, and the API enforces those permissions before returning management data.

| Capability | Implementation |
| --- | --- |
| Account administration | Create, search, filter, update, and deactivate accounts through role-protected APIs. Lists use server-side pagination and return a total count. |
| Session management | A 15-minute access JWT and a 7-day refresh session use HTTP-only cookies. Refresh tokens rotate, and reuse revokes the session. |
| Login cache | Redis keeps a signed proof of a successful password check for 60 seconds. PostgreSQL still checks the current account and creates the session. |
| Password recovery | BullMQ queues the request. A separate Nodemailer worker sends a reset link. The token expires after 15 minutes, can be used once, and a successful reset revokes existing sessions. |
| Input and abuse controls | Zod validates requests. The login route limits failed credential attempts per IP within each API process. |

**Stack** · Node.js, TypeScript, Express, PostgreSQL, Prisma, Redis, ioredis, BullMQ, Nodemailer, Zod, Swagger

## Architecture

```mermaid
flowchart LR
    UI[React frontend] --> API[Express API]
    API --> DB[(PostgreSQL)]
    API --> Cache[(Redis login cache)]
    API --> Queue[(BullMQ Redis queue)]
    Queue --> Worker[Password reset worker]
    Worker --> DB
    Worker --> Mail[SMTP provider]
```

## Run locally

Use Node.js 22.12+ or 24, npm, and a running PostgreSQL database. For the email flow, use a BullMQ-compatible Redis instance and SMTP credentials. The example uses two Redis URLs so the login cache and queue can run independently.

From the backend directory, in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Set your local values in `.env` before running migrations.

| Variable | Local value or purpose |
| --- | --- |
| `PORT` | `3000`, matching the frontend’s default API URL |
| `DATABASE_URL` | PostgreSQL connection string for your local database |
| `JWT_SECRET` | A privately generated signing secret shared by the API and worker |
| `FRONTEND_URL` | `http://localhost:5173` |
| `NODE_ENV` | `development` |
| `REDIS_URL` | `redis://127.0.0.1:6379` for the optional login cache |
| `QUEUE_REDIS_URL` | `redis://127.0.0.1:6380` for the password reset queue |
| `RESET_PASSWORD_URL` | `http://localhost:5173/reset-password` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Email provider settings for the worker |

```powershell
npx prisma migrate deploy --config src/prisma7.config.ts
npx prisma generate --config src/prisma7.config.ts
npm run create:super-admin
npm run dev
```

The super-admin command prompts for a name, a unique email, and a password. In a second terminal, start the worker when testing password recovery.

```powershell
npm run worker:password-reset
```

Check [API health](http://localhost:3000/api/v1/ping/health) and explore [Swagger UI](http://localhost:3000/api-docs). Run `npm run typecheck` to check the backend TypeScript.

## API at a glance

All routes below start with `/api/v1`.

| Area | Routes | Access |
| --- | --- | --- |
| Sign-in and registration | `POST /auth/login`, `POST /auth/register` | Public |
| Session | `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout` | Cookie-based |
| Password recovery | `POST /auth/forgot-password`, `POST /auth/reset-password` | Public request, one-time token for reset |
| Administrators | `GET /admins`, `GET /admins/:id`, `POST /admins`, `PATCH /admins/:id`, `DELETE /admins/:id` | Super admin |
| Regular users | `GET /users`, `POST /users`, `PATCH /users/:id`, `DELETE /users/:id` | Admin |

The management `DELETE` routes deactivate accounts. List routes accept `page`, `limit`, `search`, `isActive`, and `sortOrder`.

## Interview demo

1. Sign in as super admin, create an administrator, and switch to the administrator account.
2. List regular users with `GET /users?page=1&limit=10`. Try `GET /admins` with the same session and show the `403` response.
3. In Postman’s cookie manager, remove `accessToken` and keep `refreshToken`. Show `GET /auth/me` returning `401`, then refresh and repeat the request.
4. Request a password reset for a demo account you control. Show the `202` response, the email from the worker, and sign-in with the new password.

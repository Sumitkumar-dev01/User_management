http://localhost:3000/api-docs/

## Database roles and super admins

From the backend directory, apply the migrations and generate the Prisma client.

```powershell
npx prisma migrate deploy --config src/prisma7.config.ts
npx prisma generate --config src/prisma7.config.ts
```

The role migration keeps existing accounts and adds the `AccessRole`, `Permission`, and
`RolePermission` tables. A `SUPER_ADMIN` receives `MANAGE_ADMINS`, an `ADMIN`
receives `MANAGE_USERS`, and a `USER` receives neither permission. The API reads
the current account and role grants from PostgreSQL for each authenticated request.

Run this command from an interactive terminal with access to the backend database
whenever you need to create a super admin.

```powershell
npm run create:super-admin
```

Enter the name, a unique email, and the password at the prompts. The password is
hidden while typing and stored as a bcrypt hash. The command also works for the
first super admin. `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` are no longer
used. Keep connection settings such as `DATABASE_URL` in the backend environment.

## Password reset worker

The API and worker run in separate terminals. BullMQ uses the Redis instance on
port 6380, while the existing login cache uses port 6379. The local Docker
container is named user-management-queue-redis.

Use the SMTP settings in .env.example to configure the backend .env. The worker
uses TLS on port 465 and requires STARTTLS on other ports. Set RESET_PASSWORD_URL
to the frontend reset page URL. The reset page reads the token from the URL
fragment and sends it in the reset API JSON body. This backend does not provide
the page.

```powershell
npm run dev
npm run worker:password-reset
```

Send POST /api/v1/auth/forgot-password with an email field. The API responds with
202 once the request is queued. For Postman testing, get the token from the
email link after #token= and send POST /api/v1/auth/reset-password with token
and password fields. The token expires 15 minutes after the request, can be
used once, and revokes the account's existing sessions when redeemed.

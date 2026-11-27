# POSELY AI NestJS API

NestJS REST API for authentication, pose discovery, personalized recommendations, favorites and subscription plans.

## Setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```

Before generating the Prisma client, set `DATABASE_URL` to the Supabase pooler
connection string and `DIRECT_URL` to the direct connection string from the
Supabase dashboard's **Connect** panel. Keep both values and `JWT_SECRET` in
`.env`; do not commit them. The seed command adds the sample poses and plans to
the configured database and should be run once for a new project.

API: `http://localhost:4000/api/v1`

## Endpoints
- `POST /api/v1/auth/register` — `{ fullName, email, password }`
- `POST /api/v1/auth/login` — `{ email, password }`
- `GET /api/v1/poses`
- `POST /api/v1/recommendations` — JWT required; accepts `occasion, subject, outfit, location, mood, style, people`
- `GET /api/v1/favorites` — JWT required
- `POST /api/v1/favorites` — JWT required; `{ poseId }`
- `DELETE /api/v1/favorites/:poseId` — JWT required
- `GET /api/v1/plans`

The API uses PostgreSQL through Supabase. The frontend calls this API directly;
set `NEXT_PUBLIC_API_URL` to the API's base URL when it is not running on
`http://localhost:4000`. Payment routes are intentionally not activated until
a Chapa merchant account and server-side verification credentials are configured.

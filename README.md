# POSELY AI

Photography pose recommendations. Next.js is the interface. NestJS is the only business API.

## Architecture

- Frontend: `src/app` (Next.js App Router) at `http://localhost:3000`
- API: `backend/src` (NestJS) at `http://localhost:4000/api/v1`
- Database: `backend/prisma/schema.prisma` with Supabase PostgreSQL
- Next.js routes under `src/app/api/v1` only proxy requests to NestJS

Do not add business logic to Next.js route handlers. Authentication, poses, recommendations, and favorites belong in NestJS.

## Run locally

Terminal 1, API:

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```

Terminal 2, frontend, from the project root:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Copy `.env.example` to `.env.local` and `backend/.env.example` to `backend/.env` if those files are missing. Never commit `.env` files.

## Database

The active provider is PostgreSQL through Supabase. Set `DATABASE_URL` in `backend/.env` to the Supabase database connection string.

JSON-like pose attributes are stored as strings. There is no Prisma migrations folder yet; schema updates use `npx prisma db push` from `backend`.

## Production deployment

- Import this repository into Vercel with the project root set to the repository root.
- Create the API as a Render web service using the included `render.yaml` Blueprint.
- The Blueprint runs `npx prisma db push` during the build because Render's free tier doesn't support `preDeployCommand`. It explicitly installs dev dependencies so the Nest CLI is available to compile the API when `NODE_ENV=production`.
- Set Render's `DATABASE_URL` to the Supabase project's PostgreSQL session-pooler connection string, `JWT_SECRET` to a long random value, and `FRONTEND_URL` to the Vercel production URL.
- Set Vercel's server-only `API_BASE_URL` to the Render API URL. Browser requests use the same-origin Next.js proxy, so do not set a `NEXT_PUBLIC_API_URL`.
- `GEMINI_API_KEY` and `UNSPLASH_ACCESS_KEY` are optional; pose recommendations continue using the local library if either AI provider is unavailable.
- After the first API deployment, run `npm run seed` once from `backend` with the production `DATABASE_URL` to populate poses and plans.

Do not commit either production connection strings or API secrets.

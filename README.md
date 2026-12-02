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

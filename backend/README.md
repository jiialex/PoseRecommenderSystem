# POSELY AI API

NestJS API for authentication, poses, recommendations, favorites, and plans.

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```

API base: `http://localhost:4000/api/v1`

The Prisma schema in this folder is the only schema. The active provider is PostgreSQL through Supabase. Set `DATABASE_URL` in `.env` to the Supabase connection string before running the Prisma commands.

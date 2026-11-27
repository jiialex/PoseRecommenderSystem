# POSELY AI

A personalized photography pose recommendation platform. The project is split into a Next.js frontend and a NestJS REST API.

## 1. Start the NestJS backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run seed
npm run dev
```

The API runs at `http://localhost:4000`.

## 2. Start the Next.js frontend

Open a second terminal in the project root:

```bash
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Then run:

```bash
npm run dev
```

Open `http://localhost:3000`.

## User flow

- Public landing page and public pose inspiration.
- Clicking Find My Pose / Get Started opens registration.
- Existing users sign in at `/login`.
- Successful signup/login takes the user to `/dashboard`.
- The dashboard links to `/recommend`, where the user chooses occasion, subject, outfit, location, mood and photography style.
- The NestJS recommendation API scores seeded poses against those preferences.

## Notes

- Authentication uses JWT and bcrypt password hashing.
- Favorites and recommendation endpoints are protected by JWT.
- The current database is SQLite for straightforward local setup. Switch to PostgreSQL before production deployment.
- Chapa payment integration is not enabled in this starter; add merchant credentials and server-side payment verification before accepting payments.

The NestJS API loads configuration from `backend/.env` at startup. Keep production secrets out of source control.

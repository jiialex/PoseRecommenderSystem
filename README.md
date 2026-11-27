# POSELY AI

Find Your Pose. Capture Your Moment.

## Phase 1 status

- Responsive premium landing page
- Registration and login flows with validated input
- JWT authentication stored in an HTTP-only cookie
- Protected dashboard session check
- Logout and profile API endpoints
- Prisma database schema covering the Phase 1 foundation
- Database seed for plans and sample pose records

## Local setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set a secure `JWT_SECRET`
3. Create and seed the development database: `npm run setup`
4. Start the application: `npm run dev`
5. Open `http://localhost:3000`

The seeded admin account is `admin@posely.ai` with password `Admin12345!`.
Change this password or remove the seeded account before public deployment.

## Development database

SQLite is used for local development convenience. PostgreSQL will be the production
database. Update `DATABASE_URL`, change the Prisma datasource provider to
`postgresql`, and migrate JSON-like String fields to Prisma `Json` fields before
production deployment.

## API smoke test

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@posely.ai\",\"password\":\"Admin12345!\"}"
```

## Development sequence

1. Project setup, database, authentication and landing page (current)
2. Pose database, gallery and weighted recommendation engine
3. Gemini personalization
4. Subscriptions and Chapa payments
5. Admin dashboard, testing and deployment

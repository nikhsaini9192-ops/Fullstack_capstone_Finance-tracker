# FinTrack - Personal Finance & Expense Management System

Full Stack Capstone (Theme 5) built with the MERN stack: MongoDB, Express, React (Vite), Node.js.

- Live frontend: `https://finance-tracker-nine-bice-77.vercel.app/transactions`
- Live backend API: `https://fullstack-capstone-finance-tracker.onrender.com/`

## Features
**Required:** register / login / logout (JWT), add-edit-delete transactions, income & expense categories, monthly budgets, analytics charts, transaction history with search, filters, pagination and reports.

**Extra features (beyond the brief):**
1. Savings Goals - create goals with a target and deadline, add contributions, track progress.
2. CSV export - download the (filtered) transaction history as a CSV report.
3. Budget alerts - progress bars turn amber at 80% and red when a budget is exceeded.
4. Role-based authorization - `admin` role with a protected `GET /api/admin/stats` endpoint.

## Tech stack
React 18 + Vite, React Router, Axios, Recharts | Node.js, Express 4, Mongoose | MongoDB Atlas | JWT, bcryptjs, express-validator, helmet, CORS, rate limiting.

## Project structure
```
server/   Express REST API (models, routes, middleware)
client/   React single-page app
```

## Run locally
Prerequisites: Node.js 18+ and a MongoDB Atlas connection string (or local MongoDB).

```bash
# 1. Backend
cd server
cp .env.example .env        # then edit .env (MONGO_URI, JWT_SECRET)
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

## Environment variables
| Where | Name | Purpose |
|---|---|---|
| server | `MONGO_URI` | MongoDB connection string |
| server | `JWT_SECRET` | Secret used to sign tokens |
| server | `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma separated |
| server | `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| client | `VITE_API_URL` | Base URL of the backend (no trailing slash) |

## REST API
All routes except `/api/auth/register` and `/api/auth/login` need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login, returns JWT |
| GET | /api/auth/me | Current user |
| POST | /api/auth/logout | Logout |
| GET | /api/transactions | List (filters: type, category, search, from, to, page, limit) |
| POST | /api/transactions | Create |
| PUT | /api/transactions/:id | Update |
| DELETE | /api/transactions/:id | Delete |
| GET | /api/transactions/export | CSV download |
| GET | /api/budgets?month=YYYY-MM | Budgets with spent amounts |
| POST | /api/budgets | Create / update a budget |
| DELETE | /api/budgets/:id | Delete a budget |
| GET/POST | /api/goals | List / create goals |
| PUT/DELETE | /api/goals/:id | Update / delete a goal |
| POST | /api/goals/:id/contribute | Add savings to a goal |
| GET | /api/analytics/summary?month=YYYY-MM | Totals, category breakdown, 6-month trend |
| GET | /api/admin/stats | Admin only |

## Database schema
- **User**: name, email (unique), password (hashed), role (`user`/`admin`)
- **Transaction**: user, type, amount, category, description, date
- **Budget**: user, month (`YYYY-MM`), category (or `Overall`), limit - unique per user+month+category
- **Goal**: user, title, targetAmount, savedAmount, deadline

## Authentication flow
1. Register/Login -> server validates input, hashes password with bcrypt, returns a signed JWT.
2. Client stores the token and sends it as a Bearer header on every request (Axios interceptor).
3. `protect` middleware verifies the token and loads the user; every query is scoped to `req.user._id`, so users can only see their own data.
4. Logout removes the token on the client.

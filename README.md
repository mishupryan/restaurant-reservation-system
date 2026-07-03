# TableTime — Restaurant Reservation Management System

A full-stack MERN reservation system (React + Node/Express + MongoDB + JWT)
built for the Restaurant Reservation Management System assignment.

The brief is explicit that **conflict handling is a key evaluation area**, so
that's where most of the engineering effort went — the double-booking guard
here isn't a runtime "check, then insert" (which is race-prone), it's an
atomic database-level constraint. See [Reservation & availability logic](#reservation--availability-logic)
below for details.

## What makes this submission different

Most junior solutions to this brief do a query ("is this table free?")
followed by a separate insert. Under concurrent requests, two customers can
both pass the check before either write lands, producing exactly the double
booking the assignment asks you to prevent. Three things here are built to
actually close that gap rather than just handle the happy path:

1. **Atomic conflict prevention at the database layer.** A MongoDB partial
   unique index on `(table, date, slot)` — scoped to `status: "confirmed"` —
   makes MongoDB itself reject a conflicting booking, no matter how many
   requests race each other. The application-level availability check still
   exists (so the UI can show it instantly), but it is not what prevents the
   double booking; the index is.
2. **Automatic best-fit table assignment.** Customers don't have to guess
   which table to pick. Given a party size, the backend finds the *smallest*
   available table that still fits the party, so a party of 2 doesn't tie up
   an 8-top. Customers can still pick a specific table if they want one.
3. **A visual floor timeline for admins**, not just a flat list. Tables are
   rows, time slots are columns, and each cell shows who's seated there — an
   admin can read the whole day's occupancy at a glance and cancel directly
   from the grid.

## Tech stack

- **Frontend:** React 18 (Vite), React Router, Axios — plain CSS, no UI kit
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Auth:** JWT (7-day expiry), bcrypt password hashing
- **Validation:** Zod schemas on every mutating endpoint

## Project structure

```
reservation-system/
  backend/
    server.js                  # app entry point
    src/
      config/                  # db connection, shared constants (time slots, roles)
      models/                  # User, Table, Reservation (Mongoose schemas)
      middleware/               # auth (JWT + RBAC), validation, centralized error handler
      services/availabilityService.js   # core booking + auto-assignment logic
      controllers/              # route handlers, one file per resource
      routes/                   # Express routers
      validators/schemas.js     # Zod request schemas
      seed/seed.js               # seeds demo tables + admin/customer accounts
  frontend/
    src/
      api/axios.js               # axios instance with JWT interceptor
      context/AuthContext.jsx    # auth state, login/register/logout
      components/                # Navbar, ProtectedRoute
      pages/                     # Login, Register, customer + admin views
```

## Setup instructions

### Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, Docker, or a free MongoDB Atlas cluster)

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI to your MongoDB connection string,
# and set JWT_SECRET to any long random string
npm install
npm run seed     # creates 6 demo tables + an admin account + a customer account
npm run dev       # starts the API on http://localhost:5000
```

Seeded accounts (created by `npm run seed`):
| Role     | Email                  | Password    |
|----------|-------------------------|-------------|
| Admin    | admin@restaurant.com    | admin123    |
| Customer | customer@example.com    | customer123 |

Registration through the app (`/register`) always creates **customer**
accounts — there's no way to self-promote to admin through the public API.
Admins are provisioned only via the seed script (or manually in the DB),
which is a deliberate security choice, not an oversight.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# edit .env if your backend isn't on localhost:5000
npm install
npm run dev        # starts the app on http://localhost:5173
```

## Reservation & availability logic

**Time slots are fixed, not free-form.** The restaurant offers six
non-overlapping 90-minute seatings a day (11:00–12:30 ... 20:00–21:30), with
built-in gaps between them for cleaning/reset. This is a deliberate
simplification: it turns "prevent overlapping reservations" from fragile
runtime interval-overlap math into a single equality check MongoDB can
enforce natively.

**Booking flow:**
1. Customer picks a date and guest count. The frontend calls
   `GET /reservations/availability?date=...`, which returns, for every slot,
   every active table and whether it's currently booked.
2. Customer picks a slot. If they don't pick a specific table, the backend
   auto-assigns the smallest available table that fits the party
   (`pickBestFitTable` in `availabilityService.js`).
3. The reservation is inserted. If a conflicting confirmed reservation for
   that exact `(table, date, slot)` already exists, MongoDB's partial unique
   index rejects the insert with error `11000`, which the centralized error
   handler turns into a `409 Conflict` with a human-readable message.
4. **Race condition handling:** if the table was auto-assigned and the
   insert still hits a `11000` (another request grabbed the same table in
   the gap between the read and the write), the service retries once against
   the next best-fit table, rather than failing a booking that could still
   succeed on a different table.

**Cancellation** is a soft delete (`status: "cancelled"`), not a document
removal — this preserves history for the admin view and, because the unique
index only applies to `status: "confirmed"`, immediately frees the slot for
rebooking.

## Role-based access control

- **JWT** issued on login/register, carrying `{ id, role }`, verified on every
  protected request by the `protect` middleware, which loads the current user
  onto `req.user`.
- **`authorize(...roles)`** middleware gates specific routes (e.g. all of
  `/api/admin/*` and table mutations require `role === "admin"`).
- The frontend mirrors this with a `<ProtectedRoute role="...">` wrapper that
  redirects unauthenticated users to `/login` and non-admins away from admin
  routes — but this is a UX convenience only. **Every authorization decision
  is enforced again on the backend**; the frontend guard is not the security
  boundary.
- Admin accounts cannot be created through public registration (see above).

## Data model

- **User** — `name, email, password (hashed), role`
- **Table** — `label, capacity, isActive` (soft-deletable to preserve
  reservation history)
- **Reservation** — `user, table, date (YYYY-MM-DD), slot (enum), guests, status`
  with the partial unique index described above.

## Known limitations

- Time slots are a fixed daily schedule rather than fully arbitrary
  start/end times — a deliberate tradeoff for correctness and simplicity
  within the assignment's timeframe (see rationale above).
- No email/SMS confirmation (explicitly out of scope per the brief).
- No waitlist for fully booked slots.
- Frontend and backend slot lists are kept in sync manually
  (`backend/src/config/constants.js` and `frontend/src/constants.js`) since
  the two apps deploy independently; in a larger system this would be served
  from a single `/api/config` endpoint instead.
- No automated test suite (manual smoke-testing only, given the timeframe).

## Areas for improvement with more time

- Add a `/api/config` endpoint so the frontend fetches operating hours/slot
  definitions instead of duplicating the constant.
- Add an automated test suite (Jest/Supertest) specifically exercising the
  concurrent-booking race condition with parallel requests.
- Add a waitlist so customers can be notified if a slot frees up.
- Pagination on the admin reservations list for high-volume days.
- Table capacity-aware seating suggestions when a large party can't be seated
  at one table (e.g., suggest adjacent tables to combine).

## Deployment

- **Backend:** deploy to Render/Railway; set `MONGO_URI` (e.g. from MongoDB
  Atlas), `JWT_SECRET`, and `CLIENT_ORIGIN` (your deployed frontend URL) as
  environment variables. Run `npm run seed` once against the production
  database to create the admin account and starting tables.
- **Frontend:** deploy to Vercel/Netlify; set `VITE_API_URL` to your deployed
  backend's `/api` URL.

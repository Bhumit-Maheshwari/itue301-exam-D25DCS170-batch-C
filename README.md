# MediSlot — Clinic Appointment Booking System

ITUE301 · Open-Book Practical Examination (Set B)

---

## Project Structure

```text
AWDF_PrExam/
├── client/                 # React + Vite frontend (Tasks 1 & 2)
│   ├── src/
│   │   ├── components/     # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
│   │   └── utils/          # API_BASE (VITE_API_URL), time slots, fee helper
│   ├── .env.example
│   └── vite.config.js
├── server/                 # Express + Mongoose backend (Task 3)
│   ├── config/             # db.js
│   ├── controllers/        # authController, doctorController, appointmentController
│   ├── middleware/         # requestLogger, authGuard, authorize, validateAppointment, errorHandler
│   ├── models/             # User, Doctor, Appointment
│   ├── routes/             # authRoutes, doctorRoutes, appointmentRoutes
│   ├── .env.example
│   ├── seed.js             # Seeds initial doctors and patient/doctor/admin accounts
│   └── server.js
└── README.md
```

---

## MongoDB Setup Steps

1. Install MongoDB Community Server locally (or create a MongoDB Atlas cluster).
2. Ensure the MongoDB service is running on `mongodb://127.0.0.1:27017` (on Windows, verify the **MongoDB Server** service is started).
3. Set `MONGO_URI` in `server/.env` (for example `mongodb://127.0.0.1:27017/medislot`).
4. Run `npm run seed` inside `server/` to populate initial doctors and sample patient, doctor, and admin users.

---

## Backend Run Instructions (Task 3)

1. Navigate to `server/` and install dependencies:
   ```powershell
   cd server
   npm install
   ```
2. Copy `server/.env.example` to `server/.env` and set `PORT`, `MONGO_URI`, and `JWT_SECRET`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   ```
3. Seed sample doctors and login accounts:
   ```powershell
   npm run seed
   ```
4. Start the backend server (supports both `node server.js` and `npm start`):
   ```powershell
   npm start
   ```
   *(or `node server.js`)*

### Seeded Credentials
- **Patient 1:** `patient@medislot.in` / `Patient@123`
- **Patient 2:** `patient2@medislot.in` / `Patient@123`
- **Doctor 1:** `doctor@medislot.in` / `Doctor@123`
- **Doctor 2:** `doctor2@medislot.in` / `Doctor@123`
- **Admin:** `admin@medislot.in` / `Admin@123`

---

## Frontend Run Instructions (Tasks 1 & 2)

1. Navigate to `client/` and install dependencies:
   ```powershell
   cd client
   npm install
   ```
2. Configure environment variables by copying `client/.env.example` to `client/.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
4. Build for production:
   ```powershell
   npm run build
   ```

---

## Task 2: Lazy Loading Bundle Size Measurement

Measured using `npm run build` (`vite build`) in `client/`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Separate `DoctorPanel` Chunk | Notes |
| --- | --- | --- | --- |
| Before `React.lazy` (static import) | `272.75 kB` (`gzip: 85.89 kB`) | None (bundled in main JS) | 32 modules transformed into 1 JS file |
| After `React.lazy` + `Suspense` | `274.10 kB` (`gzip: 86.48 kB`) | `0.67 kB` (`gzip: 0.37 kB`) (`DoctorPanel-Oxj3DFS_.js`) | 33 modules; `DoctorPanel` is split into an on-demand chunk loaded only when visiting `/doctor` (the `+1.35 kB` in `index-*.js` is Vite's dynamic module preload runtime helper) |

**Analysis:** Moving `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>` extracts the doctor route into a separate chunk (`DoctorPanel-Oxj3DFS_.js`). Non-doctor users (patients) never download this chunk during initial load or normal booking flows; it is requested by the browser only when an authenticated `doctor` user navigates to `/doctor`. Because `DoctorPanel` currently contains a lightweight placeholder view, Vite's dynamic-import preload helper (`~1.35 kB`) slightly outweighs the extracted component code (`0.67 kB`), whereas any additional doctor-only UI or libraries added later stay isolated out of the main bundle.

---

## Task 3: Richardson Maturity Model Level

**Level Reached:** **Level 2 (HTTP Verbs & Status Codes over Resource URIs)**

- The API exposes resource-oriented endpoints (`/api/v1/auth/*`, `/api/v1/doctors`, `/api/v1/appointments/*`) and uses distinct HTTP verbs (`GET`, `POST`, `PATCH`) with appropriate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) rather than tunneling actions through a single endpoint.
- It stops at Level 2 (rather than Level 3) because JSON responses return structured resource data without HATEOAS `_links` hypermedia navigation controls.

---

## Task 5: Caching, Event-Driven Processing & Scaling Analysis

### 1. `GET /api/v1/doctors` Cache Response-Time Table (`node-cache`, 60s TTL)

*(Run `GET http://localhost:5000/api/v1/doctors` in Postman against a running MongoDB instance: clear/expire or invalidate cache via `PATCH /api/v1/doctors/:id` before each `MISS`, then run the cached `HIT` requests, and record your observed Postman response times below.)*

| Run | `X-Cache: MISS` (MongoDB, ms) | `X-Cache: HIT` (`node-cache`, ms) |
| --- | --- | --- |
| 1 | `<record from Postman>` | `<record from Postman>` |
| 2 | `<record from Postman>` | `<record from Postman>` |
| 3 | `<record from Postman>` | `<record from Postman>` |
| **Average** | **`<avg MISS ms>`** | **`<avg HIT ms>`** |

**Interpretation:** Cached `HIT` responses are served directly from process RAM via `node-cache` in sub-millisecond/minimal overhead, avoiding the network round-trip, query execution, and BSON deserialization cost of fetching doctors from MongoDB on every `MISS`.

### 2. Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 Node.js instances behind a load balancer breaks all three in-process mechanisms: `node-cache` becomes inconsistent because `PATCH /api/v1/doctors/:id` invalidates only the single instance's RAM while the other 2 instances serve stale availability; the in-process `EventEmitter` risks losing pending 2-second SMS reminders if an instance crashes or restarts and cannot distribute background jobs across workers; and the `Appointment.findOne` clash check suffers a race condition when two patients book the same slot on different instances at the exact same moment. To keep the API horizontally scalable and follow **stateless service design**, replace `node-cache` with a shared external **Redis** cache, replace the local `EventEmitter` with a durable message queue (**BullMQ/Redis** or **RabbitMQ/SQS**), and enforce slot uniqueness at the database layer using MongoDB's unique compound index (`{ doctorId: 1, date: 1, timeSlot: 1 }` with `11000` → `409`) or transactions so no shared mutable state lives inside any API instance.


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
└── README.md
```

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

## Backend & MongoDB Setup

*(To be added with Tasks 3–5.)*

---

## Task 2: Lazy Loading Bundle Size Measurement

Measured using `npm run build` (`vite build`) in `client/`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Separate `DoctorPanel` Chunk | Notes |
| --- | --- | --- | --- |
| Before `React.lazy` (static import) | `272.75 kB` (`gzip: 85.89 kB`) | None (bundled in main JS) | 32 modules transformed into 1 JS file |
| After `React.lazy` + `Suspense` | `274.10 kB` (`gzip: 86.48 kB`) | `0.67 kB` (`gzip: 0.37 kB`) (`DoctorPanel-Oxj3DFS_.js`) | 33 modules; `DoctorPanel` is split into an on-demand chunk loaded only when visiting `/doctor` (the `+1.35 kB` in `index-*.js` is Vite's dynamic module preload runtime helper) |

**Analysis:** Moving `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>` extracts the doctor route into a separate chunk (`DoctorPanel-Oxj3DFS_.js`). Non-doctor users (patients) never download this chunk during initial load or normal booking flows; it is requested by the browser only when an authenticated `doctor` user navigates to `/doctor`. Because `DoctorPanel` currently contains a lightweight placeholder view, Vite's dynamic-import preload helper (`~1.35 kB`) slightly outweighs the extracted component code (`0.67 kB`), whereas any additional doctor-only UI or libraries added later stay isolated out of the main bundle.

# MediSlot Clinic Appointment Booking System

MediSlot is a small multi-speciality clinic appointment system for the ITUE301 SET B practical. Patients can register, sign in, book in-person or video visits, filter their appointment history, and cancel eligible bookings. Doctors can advance an appointment through the clinic status sequence.

## Features

- React pages for sign-in/registration, booking, appointment history and a lazy-loaded doctor panel.
- Express REST API with JWT authentication, role checks, request logging and structured errors.
- Mongoose `User`, `Doctor` and `Appointment` models with validation, timestamps, query indexes and a partial unique active-slot index.
- Node-cache for the public doctor list and an EventEmitter reminder listener that runs after a booking response.
- UTC day storage and database-level protection against concurrent active bookings for one doctor slot.

## Technology

React, Vite, React Router DOM, Context API, Hooks, Fetch API, Node.js, Express, MongoDB, Mongoose, bcrypt, jsonwebtoken, node-cache and Node.js EventEmitter.

## Project structure

```text
frontend/src/{components,pages,context}
backend/{config,controllers,events,listeners,middleware,models,routes,seed}
README.md
```

## Prerequisites

- Node.js 20 or newer and npm.
- MongoDB Community Server locally, or a MongoDB Atlas connection string.
- MongoDB Compass and Postman/Thunder Client are useful for practical evidence.

## MongoDB and environment setup

Start MongoDB locally, or provide an Atlas URI. Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=choose_a_local_random_secret
SEED_DOCTOR_PASSWORD=choose_a_disposable_exam_password
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Real `.env` files are ignored by Git. Do not commit actual credentials.

## Install and run

In one terminal:

```bash
cd backend
npm install
npm run seed
npm start
```

The seed creates three doctors (one unavailable) and a doctor login. The login email is `doctor@medislot.example`; the password is the local `SEED_DOCTOR_PASSWORD` value you choose before running the seed.

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Patient access is created from the sign-up screen. Registration always creates a patient, even if a caller includes a `role` property in its request body.

## API endpoints

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a patient account |
| POST | `/auth/login` | Public | Verify credentials and return a one-hour JWT |
| GET | `/doctors` | Public | List doctors (`X-Cache: MISS` or `HIT`) |
| PATCH | `/doctors/:id` | Doctor | Change availability (invalidates doctor cache) |
| POST | `/appointments` | Patient | Book a slot; server computes fee |
| GET | `/appointments/my` | Patient | List the signed-in patient’s visits |
| PATCH | `/appointments/:id/cancel` | Owner | Cancel a booked visit |
| PATCH | `/appointments/:id/status` | Doctor | Advance a visit one status at a time |

Protected requests use `Authorization: Bearer <token>`. Appointment dates are stored at UTC midnight. A conflict with an existing non-cancelled booking returns HTTP 409. Duplicate active-slot index errors also map to HTTP 409, including simultaneous requests.

## How validation, authentication and roles work

This section follows the request from the browser to MongoDB and back. The main implementation is in `frontend/src/context/AuthContext.jsx`, `frontend/src/components/ProtectedRoute.jsx`, `backend/routes/`, `backend/middleware/`, `backend/controllers/` and `backend/models/`.

### 1. Patient registration and input validation

1. The sign-in page in `frontend/src/pages/LoginPage.jsx` renders the registration fields for name, email, phone and password. Browser form attributes require the fields, use email input handling, require an eight-character password and constrain the phone to ten digits. These checks improve form use, but browser checks can be bypassed, so the API and database also validate data.
2. `POST /api/v1/auth/register` accepts only the fields it reads (`name`, `email`, `password`, `phone`). It explicitly stores `role: 'patient'`; a caller cannot become a doctor by sending `role: 'doctor'` in JSON.
3. The controller rejects missing required values with HTTP 400, then hashes the password using bcrypt with 12 salt rounds. The plaintext password is not stored.
4. The `User` schema trims names and emails, lowercases and uniquely indexes email, requires a phone matching exactly ten digits, excludes password from ordinary queries (`select: false`), and restricts role values to `patient`, `doctor` or `admin`. Mongoose schema failures are converted to HTTP 400. Duplicate unique values become HTTP 409.
5. Registration returns HTTP 201 with a safe user object containing ID, name, email, phone and role. It does not return a password/hash. The frontend then calls login with the submitted email and password; registration itself does not issue a token.

### 2. Sign-in and session storage

1. `POST /api/v1/auth/login` finds the email in lowercase and explicitly selects the normally hidden password hash. It uses `bcrypt.compare` to check the submitted password.
2. Missing account and wrong password intentionally share the same HTTP 401 message (“Email or password is incorrect.”), avoiding a distinction between unknown accounts and incorrect credentials.
3. On success, the API signs a JWT containing the user ID and role, with the server's `JWT_SECRET` and a one-hour expiry. Startup fails if `JWT_SECRET` is not configured.
4. The frontend stores `{ user, token, role }` in localStorage under `medislot-session`, and `AuthProvider` restores it when the page reloads. Logout deletes that value and clears React state. This is a browser-held bearer token; the app does not use a server session or refresh-token flow.

### 3. Authentication versus authorization

These are separate checks:

- **Authentication** (`backend/middleware/authGuard.js`) answers “is this request accompanied by a valid identity?” Protected calls must include `Authorization: Bearer <token>`. Missing/malformed credentials, invalid signatures and expired JWTs return HTTP 401. A verified token is decoded into `req.user = { id, role }`.
- **Role authorization** (`backend/middleware/authorize.js`) answers “does this identity have one of the permitted roles?” Route middleware returns HTTP 403 when the token role is not allowed.
- **Record ownership** is a further check in the appointment cancellation controller: it compares the appointment's `patientId` with `req.user.id`. A signed-in user cannot cancel somebody else's appointment; that returns HTTP 403.

The role currently comes from the trusted server-side user record when login creates the JWT, and from the signed token on subsequent API calls. A normal registration request always creates a patient. The seed script is the supplied path to a doctor account: it upserts `doctor@medislot.example` with role `doctor` and a bcrypt hash of `SEED_DOCTOR_PASSWORD`. The password must be set in the backend environment before seeding. The schema also permits `admin`, but no admin account or admin-only route is implemented in this project.

### 4. Frontend route guards and API permission map

`ProtectedRoute` in the React app provides navigation behavior for user experience. A missing token is redirected to `/`; a wrong-role visitor is redirected to the other role's home area. `App.jsx` protects `/book` and `/my-appointments` for patients, and `/doctor` for doctors. These browser guards are not security boundaries: every protected API route independently runs backend authentication and authorization middleware.

| API action | API checks | Additional rule |
|---|---|---|
| Register / login | Public | Registration always assigns patient role |
| List doctors | Public | Results use a 60-second in-process cache |
| Change doctor availability | Valid JWT + doctor role | Controller accepts a boolean `isAvailable` |
| Book appointment | Valid JWT + patient role, then request validation | Fee and patient ID are assigned by server |
| List `/appointments/my` | Valid JWT + patient role | Query filters by the token's user ID |
| Cancel appointment | Valid JWT | Controller requires matching patient owner and `booked` status |
| Advance appointment status | Valid JWT + doctor role | Status must advance exactly one step |

**Doctor assignment detail:** doctor login identity is a `User` document, while bookable profiles are separate `Doctor` documents. The seed inserts three doctor profiles and one doctor-role login, but does not store a link between that login and a particular `Doctor` profile. Accordingly, the current status endpoint allows any authenticated doctor-role account to advance any appointment through the permitted status sequence; it does not verify that the doctor is assigned to that appointment. The availability update endpoint also does not link the doctor user to the doctor profile: it uses the user ID as the profile ID for the optional fee update, while a doctor-role user can update availability for the supplied profile ID. This is the implemented authorization behavior, not an assignment model.

### 5. Appointment request validation and booking

For `POST /api/v1/appointments`, middleware runs in order: JWT authentication, patient-role authorization, request validation, then the booking controller. The request accepts `doctorId`, `date`, `timeSlot` and optional `visitType` (defaults to `in-person`). The validation middleware checks:

- `doctorId` is a valid MongoDB ObjectId.
- A date is provided and parseable; its UTC calendar day is today or later. The stored value is normalized to midnight UTC, so comparisons are day-based rather than dependent on local time of day.
- `timeSlot` is one of `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00` or `12:30`.
- `visitType` is `in-person` or `video`.

The controller then confirms the doctor exists (404) and is available (400), checks for an existing non-cancelled visit in the same doctor/date/slot (409), and calculates the fee from the doctor's stored consultation fee. Video visits receive a 20% reduction (rounded to the nearest whole unit); the client cannot set the persisted fee. Patient ID comes from the verified JWT, not the request body. A successful record starts with status `booked` and gets a generated `MS…` appointment number.

There are two layers for slot protection: the controller's query gives a helpful conflict response, while the unique partial MongoDB index on doctor/date/slot is the final atomic guard during concurrent booking. It includes booked, checked-in, in-consultation and completed records, and excludes cancelled records, so a cancelled slot can be reused. Duplicate-key errors are translated to HTTP 409.

### 6. Reading, cancelling and advancing appointments

- `GET /appointments/my` queries by the authenticated user's ID, populates the doctor's name and specialization, then sorts by appointment date descending and creation time descending.
- Cancellation first finds the record, checks owner ID, and permits only status `booked`. A missing record returns 404, non-owner returns 403, and any other status returns 400. Cancellation saves status `cancelled`, which releases the unique slot constraint.
- Doctor status updates accept either MongoDB appointment ID or appointment number. Only these sequential transitions are accepted: `booked` → `checked-in` → `in-consultation` → `completed`. Invalid, skipped, backward or cancelled-to-booked changes return 400; absent records return 404.
- Mongoose models provide required fields, references, enums, bounds, timestamps and indexes as a second validation layer. The `Appointment` schema repeats the allowed slot and visit type values, and enforces non-negative fees and allowed statuses.

### 7. Errors, logging and post-booking reminder event

The API installs JSON parsing and request logging before its routes. Each completed response logs method, path, status and elapsed milliseconds. Unknown routes return JSON HTTP 404. The centralized error handler maps Mongoose validation errors to 400, cast errors to 400, MongoDB duplicate-key errors to 409, and unexpected errors to a generic HTTP 500 response without exposing internal details. Controllers pass asynchronous failures to this handler.

After persisting a booking, the API sends the HTTP 201 response and schedules an in-process `appointment-booked` event with `setImmediate`. The listener logs a simulated reminder start, waits two seconds, then logs completion. This demonstrates asynchronous event flow; it does not send an email/SMS, and an in-process event is not durable across server restarts.

### 8. Security and validation limits to understand

- Password minimum length is enforced by the frontend's form but is not repeated as a minimum in the backend `User` schema/controller. Server-side registration currently checks presence, then relies on schema validation for name, email and phone structure. Add explicit server-side password and email-format policy if this project is used beyond the practical demonstration.
- A JWT role is accepted until token expiry. There is no token revocation or database role refresh on each request; changing a role in MongoDB does not change already-issued tokens.
- `admin` is an allowed schema role but has no route permissions or user interface.
- The doctor profile and doctor login are not linked, and the current doctor endpoints do not enforce assignment. See “Doctor assignment detail” above.
- The app uses localStorage for the bearer token. Protect the frontend against script injection and use HTTPS in deployment; this repository is configured as a local learning project.

### Richardson Maturity Model

The API is **Level 2**: it uses resource-oriented URLs, HTTP methods and status codes with JSON representations.
It does not implement hypermedia controls that guide clients through available actions, so it does not reach Level 3.

## Actual lazy-loading build measurements

These are measurements from two builds of the same frontend revision: one with DoctorPanel eagerly imported and one using `React.lazy`/`Suspense`. The lazy build was rerun during the completion audit and its output matched the recorded values.

| Build | Main JS bundle | DoctorPanel chunk |
|---|---:|---:|
| Before lazy loading | 276.99 kB | Included in main bundle |
| After lazy loading | 276.58 kB | 2.48 kB |

Build output was captured with Vite 8.4.2 in [`output/build/before-lazy.txt`](output/build/before-lazy.txt) and [`output/build/after-lazy.txt`](output/build/after-lazy.txt). Browser check: open DevTools Network, select Slow 3G, load `/book` or `/my-appointments`, verify the DoctorPanel chunk is absent, then navigate to `/doctor` as a doctor and verify the chunk downloads. This Network-panel check is still pending.

## Cache performance measurements

Measure each request with Postman after the first cache miss. A doctor update should clear `doctors:all`; the next list request should be MISS and the following one HIT.

| Request | 1 | 2 | 3 | Average |
|---|---:|---:|---:|---:|
| MISS | 44.83 ms | 44.00 ms | 51.26 ms | 46.70 ms |
| HIT | 4.92 ms | 5.23 ms | 3.27 ms | 4.47 ms |

The audit verified `X-Cache: MISS` and `X-Cache: HIT` headers and confirmed that each doctor update was followed by MISS then HIT. Timings were measured around HTTP requests to the MongoDB-backed API with a local Node fetch harness after invalidating the cache before each MISS; they are not Postman measurements. They are environment-specific; the HIT requests were faster in this run.

## Scaling analysis

With three backend instances, each instance’s node-cache holds a different copy of the doctor list, so updates can leave stale values on the other two; use Redis or another shared distributed cache with shared invalidation. An in-process EventEmitter sends only to listeners in the current process, so use a shared broker or durable queue such as RabbitMQ, Kafka or a managed queue. Concurrent booking requests can both pass the application clash query, so retain atomic MongoDB uniqueness constraints and translate duplicate-key failures into HTTP 409. Keep API instances stateless and share durable state, cache and asynchronous work infrastructure across them.

## Testing instructions

1. Seed data and start the API, then confirm the server logs that it is listening on port 5000.
2. Run `npm run smoke:middleware` in `backend/` to verify 401, 403 and 404 behavior without a database.
3. Register a patient and confirm the response contains no password hash. Log in and copy the JWT.
4. Call the doctor list twice; inspect `X-Cache: MISS`, then `HIT`.
5. Book a slot, repeat the same doctor/date/time, then check for 201 followed by 409.
6. Try an unavailable doctor (400), cancel as the owner (200), and try a non-owner (403).
7. Update statuses in sequence; a skipped or backward transition should return 400.
8. Update doctor availability, then confirm the next doctor list is MISS and the next is HIT.
9. In server output, confirm the request completion line appears before `[REMINDER] done`.
10. In the frontend, verify patient registration/sign-in, doctor loading, fee calculation, both combined filters, cancellation without a refetch, route guards and lazy loading.

The local middleware smoke run verified missing and invalid JWTs return 401, doctors are rejected from patient-only endpoints with 403, patients are rejected from doctor-only endpoints with 403, and unknown routes return 404. Backend source files pass `node --check`, and the frontend production build succeeds.

Completion audit (8 December 2026): the configured MongoDB connection succeeded and selected database `test`. A database-backed HTTP integration run verified patient registration (including ignoring a supplied doctor role), login and one-hour JWT, duplicate email and schema errors, doctor listing, unavailable-doctor rejection, booking with a server-calculated fee, duplicate booking conflict, populated owner-filtered appointments, owner/non-owner cancellation, cancellation slot reuse, authorization, status progression, Mongoose cast/validation error mapping, and a concurrent same-slot race (one 201 and one 409). All temporary records created by the audit were removed. The first run passed 28 of 29 assertions and exposed a cancelled-to-booked status regression; after the targeted fix, the regression check returned 400 and the valid forward status sequence still passed.

The booking response completed in 207.77 ms during the integration run. The server's response-finish log appeared before the reminder completion log, which followed after the configured two-second delay. The measured request duration is a single-run observation, not a guaranteed latency.

Frontend source review confirms API calls, localStorage authentication, role-based routing, combined client-side filters, in-state cancellation updates, loading/error handling, dynamic fee calculation, and the lazy DoctorPanel import. The production build verifies that DoctorPanel is emitted as a separate chunk. Browser interaction checks for frontend registration/login, API wiring, filtering, cancellation state, route redirects, and the Slow 3G Network panel remain unverified: the available browser-control kernel failed to initialize in this environment. The seed command and Compass/Postman screenshots also remain unverified.

The taste skill's browser performance check ran at desktop and phone widths with 0 FAIL findings. It reported 2 WARNs because host CPU load rose from 31% to 100%, so timing verdicts were capped at WARN. It reported 0 broken requests and no layout shift issue.

## Evidence report template

Save the final report as `[RollNo]_SetB_Report.pdf`. Use actual screenshots from the local run only. If evidence capture is unavailable, use this checklist and record the limitation rather than inserting invented images:

1. MyAppointmentsPage showing AppointmentCards and both filters.
2. Postman successful booking response (201).
3. Postman duplicate booking response (409).
4. Build output with a separate DoctorPanel chunk.
5. Browser Network panel on Slow 3G showing the doctor chunk loading only after `/doctor` navigation.
6. Postman doctor list responses with `X-Cache: MISS` and `HIT`.
7. Server console showing the booking request completion before `[REMINDER] done`.
8. MongoDB Compass showing a saved Appointment document.
9. A real database validation or duplicate-key error and its safe HTTP response.

## Viva preparation

- **AuthContext:** keeps the safe user, role and JWT available across routes; localStorage preserves the session on reload.
- **ProtectedRoute:** sends signed-out users to `/` and sends users with the wrong role to the patient appointment page.
- **DoctorPanel lazy loading:** `React.lazy` makes a separate JavaScript chunk; Suspense shows “Loading doctor tools…” while it downloads.
- **Mongoose schemas:** define required fields, references, allowed values, timestamps and indexes for MongoDB documents.
- **Fee calculation:** the booking form previews the fee during render; the backend recalculates it from the stored doctor fee and ignores any client-supplied fee.
- **Slot safety:** the controller checks for a clash for a clear response, while a unique partial index is the atomic guard against simultaneous requests.
- **Cache:** the first doctors request reads MongoDB and fills a 60-second cache; later requests use the cached array until an update invalidates it.
- **Reminder event:** after persisting an appointment and sending HTTP 201, the controller emits a shared in-process event; a listener waits two seconds and simulates reminder work.

### Demonstration sequence

1. Start MongoDB, seed the database, then start the backend and Vite frontend.
2. Create a patient and sign in; book an available doctor in person and then with video to show the fee adjustment.
3. Open My appointments, combine status and visit filters, cancel a booked visit, and book that slot again.
4. In Postman, show 201, 409, unavailable-doctor 400, unauthorized 401, role 403 and invalid status 400 cases.
5. Show cache MISS/HIT and invalidation, then match the request and reminder timestamps.
6. Sign in with the seeded doctor, open DevTools Network, and demonstrate the lazy DoctorPanel chunk and status progression.

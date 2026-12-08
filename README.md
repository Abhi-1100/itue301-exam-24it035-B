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

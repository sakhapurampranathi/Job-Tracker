# Job Application Tracker

A full-stack MERN app to track internship and job applications in one place:
company, role, status, notes and progress.

**Problem it solves:** applications get scattered across emails, messages and
spreadsheets. This app keeps them in one dashboard with status tracking,
filters and search.

## Features
- Register and login (JWT authentication, bcrypt password hashing)
- Add, edit and delete applications (company, role, job link, status, date, notes)
- Status flow: Applied, Online Test, Interview, Offer, Rejected
- Filter by status and search by company (case-insensitive)
- Dashboard cards showing the count per status
- Validation and error handling on both frontend and backend
- Each user can only see and change their own applications

## Tech Stack
MongoDB, Express.js, React (Vite), Node.js, Mongoose, JSON Web Tokens,
bcryptjs, Axios, React Router, Jest, Supertest

## Architecture
```
job-tracker/
├── server/
│   ├── config/        database connection
│   ├── models/        User, Application (Mongoose schemas)
│   ├── controllers/   authController, applicationController
│   ├── middleware/    authMiddleware (protect)
│   ├── routes/        authRoutes, applicationRoutes
│   ├── tests/         Jest + Supertest tests
│   ├── app.js         Express app, routes, global error handler
│   └── server.js      DB connection and server start
└── client/
    └── src/
        ├── services/    api.js (Axios instance, adds token to every request)
        ├── context/     AuthContext (login state)
        ├── components/  ProtectedRoute, ApplicationForm
        └── pages/       Login, Register, Dashboard
```

Request flow: route, middleware (token check), controller, model, MongoDB.

## API Endpoints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Create account, returns token |
| POST | /api/auth/login | No | Login, returns token |
| GET | /api/applications | Yes | List own applications (?status= and ?search=) |
| POST | /api/applications | Yes | Create application |
| PUT | /api/applications/:id | Yes | Update (owner only) |
| DELETE | /api/applications/:id | Yes | Delete (owner only) |
| GET | /api/applications/stats | Yes | Count per status |

## Setup and Installation
Requirements: Node.js 20+, MongoDB (local or Atlas)

1. Clone the repo
   ```
   git clone https://github.com/sakhapurampranathi/Job-Tracker.git
   cd Job-Tracker
   ```
2. Backend
   ```
   cd server
   npm install
   cp .env.example .env     # then fill in your values
   ```
3. Frontend
   ```
   cd ../client
   npm install
   ```

## Running the Application
Use two terminals:
```
# Terminal 1
cd server && npm run dev     # http://localhost:5000

# Terminal 2
cd client && npm run dev     # http://localhost:5173
```
Open http://localhost:5173

## Screenshots
| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Filter | Edit form |
|---|---|
| ![Filter](docs/screenshots/filter.png) | ![Edit](docs/screenshots/edit.png) |

## Testing
**Manual API testing (curl):**
- Register with valid data: 201 and token
- Register with an existing email: 400
- Register with a password shorter than 6 characters: 400
- Register with a missing field: 400
- Login with valid credentials: 200 and token
- Login with a wrong password or unknown email: 401
- Login with a missing password: 400
- Applications routes without a token: 401
- Create, list, stats, update and delete with a token
- Invalid ObjectId on delete: 400

**Manual UI testing:** register, login, logout, refresh keeps the session,
wrong password shows an error, add, edit, delete, filter, search and stats.

**Automated tests (Jest + Supertest):** 12 tests in `server/tests/api.test.js`
covering health, auth (register, duplicate email, short password, missing
fields, login, wrong password) and applications (token protection, create and
list, validation, invalid id, per-user data isolation). They run against a
separate Atlas database (`MONGO_URI_TEST`), and the suite refuses to run if it
points to the main database. Run with `cd server && npm test`.

## AI Development Experience (Code0)

### Task 1: JWT authentication (planning and code generation)
- **What Code0 did:** In Planned mode it read my project, noticed that the User
  model uses `select: false` on password (so login must call `.select("+password")`),
  and generated the register and login controllers, the `protect` middleware and
  the auth routes, mounted at `/api/auth`.
- **What I verified:** I read the code line by line and tested it with curl:
  duplicate email (400), short password (400), wrong password (401),
  unknown email (401), missing fields (400), valid login (200 with token).
  Passwords never appear in responses.
- **Issues found:** Code0's commit check ran `npm test`, which failed because
  `package.json` had no test script. Code0's summary still said the suite ran
  cleanly, but the log showed "Missing script". I confirmed the cause and added
  the script myself.
- **Outcome:** Working JWT authentication.![Code0 auth plan](docs/screenshots/task1.png)

### Task 2: Application CRUD (planning)
- **What Code0 did:** Produced a plan for the CRUD API: ownership checks on
  update and delete, `/stats` defined before `/:id`, ObjectId validation, and
  all routes protected.
- **What happened:** The free OpenRouter model failed during the build step
  (malformed tool-call output, daily free-request limit reached).
- **What I did:** I approved Code0's plan and completed the controller and
  routes myself using another AI assistant, following the plan. I reviewed the
  code and tested it with curl: 401 without a token, 201 on create, list,
  stats, update, delete, and 400 for an invalid ID.
- **Outcome:** Working CRUD with per-user data isolation.
![Code0 CRUD plan](docs/screenshots/task2.png)

### Task 3: ApplicationForm component
- **What Code0 did:** Planned and built `ApplicationForm.jsx` (required fields,
  status dropdown, 500-character notes counter, edit mode through `initialData`).
  Its `npm run build` check passed.
- **What I verified:** Used it in the dashboard for add and edit. Checked that
  empty company or role shows errors, that status values match the backend enum,
  and that the date prefills correctly in edit mode (the backend returns an ISO
  date, so the dashboard trims it to `YYYY-MM-DD`).
- **Note:** The dashboard page that uses this form was built with an AI
  assistant. I tested it manually and fixed the issues I found.
- **Outcome:** Working add and edit form.

![Code0 form plan](docs/screenshots/task3.png)

### Task 4: Automated tests (Test Writer)
- **What Code0 did:** Planned and wrote the Jest + Supertest suite (12 tests).
- **What went wrong:** The first run failed (9 of 12). I found that the env
  file path was wrong, the database connection hooks were described in a
  comment but never written, and the test URI pointed to a local MongoDB that
  does not exist on my machine.
- **What I did:** Fixed the path, added the hooks, pointed the tests to a
  separate Atlas test database with a safety check against the main database,
  and made test emails unique per test.
- **Verified:** - **Verified:** 12 of 12 tests pass against the separate test database.

![Code0 first test run](docs/screenshots/task4.png)


## Known Limitations
- The JWT is stored in localStorage (XSS risk). A production app should use httpOnly cookies.
- The `protect` middleware does not re-check that the user still exists in the database.
- No pagination, password reset or email verification.
- Dashboard stats show overall counts and do not change with the list filters.
- Free OpenRouter model limits caused some Code0 builds to fail.
-Tests share one Atlas test database, so they run one at a time (--runInBand).
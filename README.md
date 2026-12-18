# Crisis Connect

A full-stack MERN (MongoDB, Express.js, React + Vite, Node.js) community-driven emergency communication and resource coordination platform.

## Features Implemented

- **Authentication & Role-Based Access Control (RBAC)**:
  - Citizen registration (`user`), student volunteer registration (`ncc_volunteer`, `nss_volunteer`), bcrypt password hashing, JWT authentication, and server-side role verification.
  - Public registration strictly blocks `admin` creation.
- **Professional Civic Landing Page**:
  - Live community metrics from MongoDB, recent emergency reports preview, platform workflow overview, volunteer wings overview, and Lost & Found highlight.
- **User Dashboard & Profile**:
  - Welcome summary, personal emergency reports, volunteer registration status, assigned response tasks, Lost & Found summary, and editable profile information.
- **Emergency Reporting Module**:
  - Report Flood, Fire, Road accident, Medical emergency, Natural disaster, Missing person, Infrastructure damage, or Other emergencies with severity (`Low`, `Medium`, `High`, `Critical`), location, date/time, contact info, and optional image upload.
  - Search and filter by category, severity, status, and location with card/table views and detailed incident pages.
- **Volunteer Management Module**:
  - Supports **NCC**, **NSS**, **Scouts and Guides**, **Junior Red Cross (JRC)**, and **General Social Volunteers**.
  - Citizens/students can apply, edit their volunteer profile, track `Pending` / `Approved` / `Rejected` status, and view assigned emergency tasks.
- **Lost & Found Module**:
  - Publish Lost or Found item notices with optional photo and verification clue.
  - Privacy-protected contact details (masked publicly until ownership is verified).
  - Claimants submit proof of ownership; original posters (or admins) verify claims and mark items `Recovered`.
- **Administrator Dashboard (`/admin`)**:
  - Live overview metrics + category/severity/volunteer charts.
  - **User Management**: Search, filter, inspect details, edit user info/role, suspend/activate, delete (protected against deleting self or the last active administrator).
  - **Emergency Management**: Create, edit, verify, reject, update status/severity, assign approved volunteers, and delete reports.
  - **Volunteer Management**: Approve/reject applications, edit details, remove registrations, view assigned tasks count.
  - **Lost & Found Management**: Add, edit, mark recovered, and delete notices.
  - **Activity Log**: Audit trail of administrative actions.

---

## Project Structure

```
Crisis_Connect_Reconstructed/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ProtectedRoute, Badges, Admin tabs
│   │   ├── context/            # AuthContext (JWT session state)
│   │   ├── layouts/            # MainLayout
│   │   ├── pages/              # Landing, Auth, Dashboard, Emergencies, Volunteers, LostFound, Admin
│   │   ├── services/           # Centralized Axios API client
│   │   ├── styles/             # Civic theme stylesheet
│   │   └── utils/              # Constants & formatters
│   ├── .env.example
│   └── package.json
├── server/                     # Node.js + Express + Mongoose backend
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Route business logic
│   ├── middleware/             # Auth, RBAC, Multer image upload, error handling
│   ├── models/                 # User, EmergencyReport, Volunteer, LostFound, AdminActivity
│   ├── routes/                 # /api/auth, /api/users, /api/reports, /api/volunteers, /api/lost-found, /api/admin, /api/public
│   ├── scripts/                # Secure admin initialization script (createAdmin.js)
│   ├── tests/                  # Automated integration test suite
│   ├── utils/                  # Validators & admin activity logger
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

---

## Setup & Installation

### Requirements
- Node.js 18+ (LTS)
- MongoDB Atlas connection URI (or local MongoDB server)

### 1. Backend Setup

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and configure your values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/crisis_connect?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string
CLIENT_URL=http://localhost:5173
```

#### Create the Initial Administrator Account

Run the secure admin initialization script (never registers an admin publicly):

```bash
cd server
npm run create-admin
```

You will be prompted for the administrator's name, email, and password (or you can set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`). The script prevents creating duplicate admins if one already exists.

#### Start the Backend Server

```bash
cd server
npm run dev
```

The API server runs at `http://localhost:5000`.

### 2. Frontend Setup

Open a second terminal:

```bash
cd client
npm install
```

Optionally copy `client/.env.example` to `client/.env` if your backend URL differs from `http://localhost:5000/api`.

Start the Vite development server:

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Automated Backend Tests

The backend includes an end-to-end API integration test suite using `node --test` and `mongodb-memory-server` covering registration, login, emergency reporting, volunteer approval & assignment, Lost & Found ownership verification, RBAC authorization, and admin audit logging:

```bash
cd server
npm test
```

---

## Evaluation Demonstration Guide

1. **Public Landing & Feed**: Open `http://localhost:5173` and browse live community stats, Emergency Reports, Volunteers, and Lost & Found.
2. **Citizen Registration & Login**: Click **Register**, create a citizen account, log in, and inspect `/dashboard` and `/profile`.
3. **Emergency Reporting**: Click **Report an Emergency**, fill in details (with optional photo), submit, and view the report in `/emergencies`.
4. **Volunteer Application**: Register or sign in as a user, go to `/volunteers`, submit an NCC/NSS/JRC/Scouts/General application, and check the `Pending` status.
5. **Lost & Found Ownership Verification**: Publish a Found item notice as User A, submit an ownership claim as User B, and verify the claim as User A to mark it `Recovered`.
6. **Administrator Operations**: Log in with the admin account created via `npm run create-admin`, open `/admin`, verify/edit/assign volunteers to reports, approve volunteer applications, manage users, moderate Lost & Found notices, and inspect the Activity Log.

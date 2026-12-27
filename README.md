# CampusFind – KCT Lost and Found Portal

> **"Lost Something? Let's Find It Together!"**

**CampusFind** is a full-stack **MERN** Lost and Found Management System designed for **Kumaraguru College of Technology (KCT)**.

## Problem Statement

Across KCT's campus — library, academic blocks, canteens, labs, and parking areas — students frequently misplace ID cards, electronics, books, wallets, keys, and accessories. Recovery usually relies on scattered WhatsApp groups and word of mouth where messages quickly get buried. **CampusFind** provides one centralized, searchable portal where students report lost/found belongings and admins manage the full recovery lifecycle.

---

## Core Features

- **KCT-Branded Responsive UI**: Official KCT logo (preserved in original colours and proportions), deep navy/blue/teal palette, clean white surfaces, smooth hover animations, and mobile-first responsiveness.
- **Public Student Portal**:
  - **Home** (`/`): Welcome hero, *Report Lost Item* and *Report Found Item* actions, live MongoDB-aggregated statistics (**Total**, **Lost**, **Found**, **Returned**), and recently reported items feed.
  - **Report Lost & Found** (`/report-lost`, `/report-found`): Dedicated validated forms capturing Item Name, Category, Description, Campus Location, Date, and complete **Student Contact Details** (Name, Roll No, Department, Year, Contact Phone Number, Email ID).
  - **Browse Items** (`/browse`): Debounced search (item name, description, location, roll no, department, student name), Lost/Found filter, Category filter, Status filter (`Open` / `Returned`), Latest/Oldest sorting, clickable `tel:` / `mailto:` contact links, and detailed item modal.
  - **About** (`/about`): Mission, workflow overview, and architecture summary.
- **Protected Admin Portal** (`/admin/login` & `/admin`):
  - **MongoDB-backed Admin authentication** using **bcrypt** password hashing and signed **JWT** tokens (`8h` expiry).
  - Live KPI cards (`Total`, `Open`, `Returned`, `Lost / Found`).
  - **Export to Excel (`.xlsx`)**: Export All Reports, Export Lost Reports, or Export Found Reports as formatted spreadsheets with bold headers and 12 columns.
  - **Admin Image Viewer**: View uploaded report images (with enlarged preview modal) or `"No Image Available"` when none was attached.
  - Management table with search/filters, **View Details**, **Return / Reopen**, **Edit** (`/edit/:id`), and **Delete** (with confirmation modal).
- **Automatic Email Confirmation & Optional Image Upload**:
  - Students receive an automatic HTML confirmation email (`CampusFind – Report Submission Confirmation`) via **Resend** after their report is saved in MongoDB (non-blocking if email delivery fails; duplicate emails prevented).
  - Students can optionally attach a **JPG, JPEG, or PNG** image (max **400 KB**) with live preview, replace, and remove controls.
- **Student Privacy Model**: Individual reports, uploaded images, and student contact details (name, phone, email) are accessible **only** to authenticated admins.
- **UX & Error Handling**: Loading states, empty states, toast notifications, centralized Express error handling, CORS protection, and zero hardcoded mock data replacing the database.

---

## Technologies Used

| Layer | Technology |
| :--- | :--- |
| Frontend | React.js 18 (Vite), React Router DOM 6, Axios, Lucide React, Custom CSS |
| Backend | Node.js (v18+), Express.js 4, Helmet, CORS, Morgan, dotenv |
| Database | MongoDB (Atlas or Local), Mongoose 8 |
| Security & Auth | `bcryptjs` (password hashing), `jsonwebtoken` (JWT Bearer auth) |
| Testing | Node.js built-in test runner (`node --test`) |

---

## Application Architecture

```mermaid
flowchart LR
  User["Student / Admin (Browser)"] --> React["React.js Frontend (Vite :5173)"]
  React -->|Axios REST API + JWT| Express["Express.js API (:5000)"]
  Express --> Middleware["CORS / Helmet / Validation / JWT Auth"]
  Middleware --> Controllers["Item & Admin Controllers"]
  Controllers --> Mongoose["Mongoose ODM (Item & Admin Models)"]
  Mongoose --> MongoDB[("MongoDB Atlas / Local")]
```

### Folder Structure

```text
├── client/
│   ├── public/kct-logo.jpg          # Official KCT logo (unmodified)
│   ├── src/
│   │   ├── api/itemApi.js           # Axios instance, JWT interceptor & API helpers
│   │   ├── components/              # Navbar, Footer, ItemCard, ItemForm, Modals, Loader, EmptyState
│   │   ├── constants/               # Categories, KCT departments, years, locations
│   │   ├── context/                 # AuthContext (JWT session) & ToastContext
│   │   ├── pages/                   # Home, Browse, Report, Edit, About, AdminLogin, AdminDashboard, NotFound
│   │   ├── App.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── vite.config.js               # Proxies /api -> http://127.0.0.1:5000
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/db.js             # Mongoose connection, URI validation & lifecycle logs
│   │   ├── controllers/             # itemController.js & adminController.js
│   │   ├── middleware/              # adminAuth.js (JWT), errorHandler.js, validateObjectId.js
│   │   ├── models/                  # Item.js & Admin.js (bcrypt hash, hidden passwordHash)
│   │   ├── routes/                  # itemRoutes.js & adminRoutes.js
│   │   ├── scripts/seedAdmin.js     # Explicit CLI admin seed/password reset script
│   │   ├── utils/ensureAdmin.js     # Bootstraps bcrypt-hashed admin on startup if missing
│   │   ├── validators/              # Server-side payload validation & regex escaping
│   │   ├── app.js                   # Express app factory
│   │   └── server.js                # Entry point & graceful shutdown
│   ├── tests/api.test.js            # Automated validation, JWT, CORS & error tests
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (`node -v`)
- **npm** (`npm -v`)
- **MongoDB Atlas** free M0 cluster (recommended) or local MongoDB server

---

## MongoDB Atlas Configuration

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas) and deploy a free **M0** cluster.
2. Go to **Database Access → Add New Database User** and create a username & password.
3. Go to **Network Access → Add IP Address** and add `0.0.0.0/0` (for development/evaluation).
4. Go to **Cluster → Connect → Drivers → Node.js** and copy the connection string.
5. Insert `/campusfind` before `?retryWrites=true&w=majority`:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/campusfind?retryWrites=true&w=majority
   ```
   *(If your password contains special characters like `@`, `#`, `:`, URL-encode them, e.g. `@` → `%40`.)*

---

## Environment Variable Setup

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```
Variables:
| Variable | Purpose |
| :--- | :--- |
| `PORT` | Backend server port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas or local connection string *(required)* |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated (CORS) |
| `JWT_SECRET` | Secret key used to sign admin JWT tokens |
| `ADMIN_EMAIL` | Admin account email bootstrapped into MongoDB |
| `ADMIN_PASSWORD` | Admin password (hashed with **bcrypt** before saving to MongoDB) |
| `SMTP_HOST` | SMTP server host for Nodemailer (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | SMTP port (`587` for TLS, `465` for SSL) |
| `SMTP_USER` | SMTP login username / email |
| `SMTP_PASS` | SMTP password or app password |
| `EMAIL_FROM` | Sender email address |
| `EMAIL_FROM_NAME` | Sender display name (default `CampusFind`) |
| `NODE_ENV` | `development` or `production` |

> Never commit `server/.env` or credentials to GitHub (already excluded by `.gitignore`).

### Frontend (`client/.env` — optional)
By default, Vite proxies `/api` requests to `http://127.0.0.1:5000`. If deploying separately, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` to your deployed API URL.

---

## Installation & Running

### 1. Start the Backend (`server/`)
```bash
cd server
npm install
npm run dev
```
On successful startup you will see:
- `MongoDB connected successfully: <host>/campusfind`
- `Admin account created in MongoDB (bcrypt-hashed) for: <ADMIN_EMAIL>` *(first run)*
- `CampusFind API server running on http://localhost:5000`
- `Health check: http://localhost:5000/api/health`

To reset or update the admin password from `server/.env` later:
```bash
npm run seed:admin
```

### 2. Start the Frontend (`client/`)
In a separate terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://127.0.0.1:5173` (or `http://localhost:5173`).

---

## Available API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connection health check |
| `GET` | `/api/items` | Admin (JWT) | List items (`search`, `type`, `category`, `status`, `sort`, `limit`) |
| `GET` | `/api/items/export` | Admin (JWT) | Export reports as `.xlsx` (`type=all`, `Lost`, or `Found`) |
| `GET` | `/api/items/stats` | Public | Aggregated counts (`totalReports`, `lostItems`, `foundItems`, `returnedItems`, `openItems`) |
| `GET` | `/api/items/:id` | Admin (JWT) | Retrieve a single item report by ObjectId |
| `GET` | `/api/items/:id/image` | Admin (JWT) | Stream uploaded item image |
| `POST` | `/api/items` | Public | Create a new Lost or Found report (JSON or `multipart/form-data` with optional image) |
| `POST` | `/api/admin/login` | Public | Verify bcrypt password against MongoDB & return JWT |
| `GET` | `/api/admin/me` | Admin (JWT) | Verify active admin JWT session |
| `PUT` | `/api/items/:id` | Admin (JWT) | Update an existing item report |
| `PATCH` | `/api/items/:id/status` | Admin (JWT) | Toggle status between `Open` and `Returned` |
| `DELETE` | `/api/items/:id` | Admin (JWT) | Permanently delete an item report |

---

## Testing

Run backend validation, security, JWT, CORS, and route tests:
```bash
cd server
npm test
```

Verify the React production build:
```bash
cd client
npm run build
```

---

## Cloud Deployment (Vercel + Render + MongoDB Atlas)

### 1. Database — MongoDB Atlas
- Ensure your cluster is active and **Network Access** allows your Render service (or `0.0.0.0/0` for free-tier dynamic IPs).

### 2. Backend — Render (Free Web Service)
- Create a **New Web Service** connected to this GitHub repository.
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `MONGODB_URI` = your Atlas connection string
  - `CLIENT_URL` = your Vercel production URL (e.g. `https://campusfind-kct.vercel.app`)
  - `JWT_SECRET` = strong random string
  - `ADMIN_EMAIL` = your admin email
  - `ADMIN_PASSWORD` = strong admin password

### 3. Frontend — Vercel (Free Hobby Project)
- Import this GitHub repository in Vercel.
- **Root Directory:** `client`
- **Framework Preset:** `Vite` (`npm run build`, output `dist`)
- **Environment Variable:**
  - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
- `client/vercel.json` is already included so React Router sub-routes (`/browse`, `/admin`, etc.) work on refresh.

---

## Troubleshooting

- **`Backend server is offline (port 5000)`**: Start the backend with `cd server && npm run dev`.
- **`MONGODB_URI in server/.env is still a placeholder`**: Paste your real MongoDB Atlas URI into `server/.env` and restart the backend.
- **Atlas `Authentication failed`**: Double-check username/password and URL-encode special characters in the password.
- **Atlas `ServerSelectionError` / timeout**: Whitelist your IP (or `0.0.0.0/0` for dev) under Atlas → **Network Access**.
- **Admin login says invalid credentials**: Confirm `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env`, then run `npm run seed:admin` in `server/`.

---

## Screenshots / Demo

> Add 3–4 screenshots of your running app here (Home page, Report Form, Browse Items, Admin Dashboard) or a short video link before submitting.

---

## AI Development Experience (Code0 VS Code Extension)

> Fill in 3–5 real development activities where you used the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), explaining how it helped, what you independently verified, and the final outcome.

1. **Task 1 — [Title]**
   - **How Code0 helped:** _Describe the task/prompt._
   - **What I independently verified:** _Describe your checks/tests._
   - **Outcome:** _Final result._

2. **Task 2 — [Title]**
   - **How Code0 helped:** _..._
   - **What I independently verified:** _..._
   - **Outcome:** _..._

3. **Task 3 — [Title]**
   - **How Code0 helped:** _..._
   - **What I independently verified:** _..._
   - **Outcome:** _..._

---

## Known Limitations

- **Single admin role**: Students can browse and submit reports without accounts; report editing, status updates, and deletion require admin login.
- **No image uploads yet**: Reports rely on structured text descriptions instead of uploaded item photos.
- **No automated notifications**: Students contact each other using the clickable phone number or email address shown on reports.
- **Live MongoDB required**: No dummy/hardcoded data substitutes for the database; `server/.env` must contain a valid `MONGODB_URI` for persistence and end-to-end API operation.

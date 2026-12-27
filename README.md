# CampusFind – KCT Lost and Found Portal

> **"Lost Something? Let's Find It Together!"**

**CampusFind** is a full-stack **MERN** Lost and Found Management System designed for **Kumaraguru College of Technology (KCT)**.

## Problem Statement

Across KCT's campus — library, academic blocks, canteens, labs, and parking areas — students frequently misplace ID cards, electronics, books, wallets, keys, and accessories. Recovery usually relies on scattered WhatsApp groups and word of mouth where messages quickly get buried. **CampusFind** provides one centralized, searchable portal where students report lost/found belongings and admins manage the full recovery lifecycle.

---

## Core Features

- **Student portal:** Home page with aggregate report statistics, validated Lost and Found forms, and a public browse page with filters and sorting.
- **Privacy-safe public listings:** Public listing responses include item details such as name, category, location, date, status, and image availability, but exclude student contact fields.
- **Admin portal:** JWT-protected login and report management, including search, status tracking, report linking, image viewing, notification retry, and Excel export.
- **Images:** Optional JPG, JPEG, or PNG uploads up to 400 KB. Images are stored in MongoDB and are available through public and admin image routes.
- **Email:** Optional HTML submission and return notifications through Brevo. Delivery status is recorded and can be retried by an admin.
- **Validation and errors:** Server-side validation, JSON error responses, CORS configuration, and status codes for common request and database errors.

---

## Technologies Used

| Layer | Technology |
| :--- | :--- |
| Frontend | React.js 18 (Vite), React Router DOM 6, Axios, Lucide React, Custom CSS |
| Backend | Node.js (v18+), Express.js 4, Helmet, CORS, Morgan, dotenv |
| Database | MongoDB (Atlas or Local), Mongoose 8 |
| Security & Auth | `bcryptjs` (password hashing), `jsonwebtoken` (JWT Bearer auth) |
| Testing | Node.js built-in test runner (`node --test`) for the backend |

---

## Application Architecture

```mermaid
flowchart LR
  User["Student / Admin (Browser)"] --> React["React.js Frontend (Vite :5173)"]
  React -->|Axios REST API + JWT for admin requests| Express["Express.js API (:5000)"]
  Express --> Middleware["CORS / Helmet / Validation / Admin JWT"]
  Middleware --> Controllers["Item & Admin Controllers"]
  Controllers --> Mongoose["Mongoose ODM (Item & Admin Models)"]
  Mongoose --> MongoDB[("MongoDB Atlas / Local")]
  Controllers -->|Optional email notifications| Brevo["Brevo API"]
```

### Folder Structure

```text
├── client/
│   ├── public/                      # Static assets, including the KCT logo
│   ├── src/
│   │   ├── api/itemApi.js           # Axios client and API helpers
│   │   ├── components/              # Shared forms, cards, modals, and UI
│   │   ├── constants/               # Categories, departments, locations, and formatting
│   │   ├── context/                 # Admin authentication and toast state
│   │   ├── pages/                   # Home, Browse, Report, Edit, About, and Admin pages
│   │   ├── App.jsx                  # Routes and application providers
│   │   ├── main.jsx                 # React entry point
│   │   └── index.css
│   ├── .env.example
│   ├── vite.config.js               # Vite server and local API proxy
│   ├── vercel.json                  # Vercel build and SPA route fallback
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/db.js             # MongoDB connection and URI validation
│   │   ├── controllers/             # Item and admin request handlers
│   │   ├── middleware/              # Admin auth, uploads, ID checks, and errors
│   │   ├── models/                  # Admin, item, and item-image schemas
│   │   ├── routes/                  # Item and admin API routes
│   │   ├── scripts/seedAdmin.js     # Create or reset the admin account
│   │   ├── utils/                   # Admin bootstrap, email, and Excel helpers
│   │   ├── validators/              # Server-side item validation
│   │   ├── app.js                   # Express app setup
│   │   └── server.js                # Startup and graceful shutdown
│   ├── tests/api.test.js            # Backend tests using Node's test runner
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18 or later (`node -v`)
- **npm** (`npm -v`)
- A MongoDB Atlas cluster or local MongoDB instance
- A Brevo account and verified sender address only if email notifications are needed

---

## MongoDB Atlas Configuration

1. Create a MongoDB Atlas cluster or start a local MongoDB server.
2. Create a database user with access to the CampusFind database.
3. Allow database access only from the IP addresses or hosts that need it.
4. Copy the connection string and include the `campusfind` database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/campusfind?retryWrites=true&w=majority
   ```
   URL-encode special characters in the username or password.

---

## Environment Variable Setup

### Backend (`server/.env`)
From the repository root, copy the example file:
```powershell
Copy-Item server\.env.example server\.env
```

Edit `server/.env` with your own values. Do not commit `.env` files or real credentials.

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `MONGODB_URI` | Yes (or `MONGO_URI`) | MongoDB connection string. |
| `PORT` | No | API port; defaults to `5000`. |
| `CLIENT_URL` | No | Comma-separated allowed frontend origins. Defaults to local Vite origins. |
| `JWT_SECRET` | In production | Admin JWT signing secret. Use a strong private value. |
| `ADMIN_SECRET` | No | Alternative JWT signing secret if `JWT_SECRET` is not set. Prefer `JWT_SECRET`. |
| `ADMIN_EMAIL` | For initial admin setup | Admin account email. Used with `ADMIN_PASSWORD` to create an account at startup when missing. |
| `ADMIN_PASSWORD` | For initial admin setup | Initial admin password; stored in MongoDB as a bcrypt hash. |
| `BREVO_API_KEY` | For email | Brevo API key. |
| `EMAIL_FROM` | For email | Verified Brevo sender email. |
| `EMAIL_FROM_NAME` | No | Email sender display name; defaults to `CampusFind`. |
| `NODE_ENV` | No | Application environment, such as `development` or `production`. |

When `JWT_SECRET` is not set outside production, the application uses a development fallback. Do not use that fallback in production.

### Frontend (`client/.env` — optional)

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `VITE_API_URL` | No | Backend API base URL. Defaults to `/api`; during local development Vite proxies this path to `http://127.0.0.1:5000`. For a separately hosted frontend, set it to the deployed API URL. |

See `client/.env.example`.

---

## Installation & Running

### 1. Start the backend

In a terminal:
```bash
cd server
npm install
npm run dev
```

The API uses port `5000` by default. Check the API and current database connection state at `http://localhost:5000/api/health`.

To create or reset the admin account using the current `server/.env` values:
```bash
cd server
npm run seed:admin
```

### 2. Start the frontend

In a separate terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal, usually `http://localhost:5173`.

---

## Available API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API and database connection status |
| `GET` | `/api/items/stats` | Public | Aggregate report counts |
| `GET` | `/api/items/public` | Public | Privacy-safe item listing |
| `GET` | `/api/items/public/:id/image` | Public | Image for a public item listing |
| `POST` | `/api/items` | Public | Submit a report with JSON or multipart form data |
| `POST` | `/api/admin/login` | Public | Authenticate admin and issue a JWT |
| `GET` | `/api/admin/me` | Admin JWT | Verify the current admin session |
| `GET` | `/api/items` | Admin JWT | Search and list full reports |
| `GET` | `/api/items/export` | Admin JWT | Export reports to Excel |
| `GET` | `/api/items/:id` | Admin JWT | Read a full report |
| `GET` | `/api/items/:id/image` | Admin JWT | Read an image through the admin route |
| `PUT` | `/api/items/:id` | Admin JWT | Edit a report |
| `PATCH` | `/api/items/:id/status` | Admin JWT | Update report or tracking status |
| `PATCH` | `/api/items/:id/link` | Admin JWT | Link or unlink Lost and Found reports |
| `POST` | `/api/items/:id/notifications/retry` | Admin JWT | Retry pending or failed notifications |
| `DELETE` | `/api/items/:id` | Admin JWT | Delete a report |

The public `POST /api/items` response never returns the stored report or student contact details. A new submission returns a confirmation and safe email-delivery information when available. A duplicate idempotency key returns only a generic confirmation, without the existing report type or notification status.

## Testing

Run the backend tests:
```bash
cd server
npm test
```

The Node.js test suite covers URI and item validation, admin password hashing, health and CORS behavior, authentication, error responses, privacy-safe submission responses, Excel generation, email helpers, and image-upload checks. It does not connect to a live MongoDB instance.

Build the React frontend for production:
```bash
cd client
npm run build
```

The frontend package does not currently define a separate automated test command.

## Privacy and security

- Public listing responses omit student name, roll number, department, year, phone, and email.
- Public submission responses return a confirmation rather than the stored report. Duplicate-key responses do not reveal the existing report type or notification status.
- Full report details and Excel exports require an admin JWT.
- Images are intentionally available through the public image route. Do not upload images containing information that should remain private.
- Admin JWTs expire after eight hours and are stored by the browser in local storage.

## Error handling and asynchronous requests

- The Express error handler returns JSON errors and handles malformed JSON (`400`), oversized JSON bodies (`413`), invalid identifiers (`400`), duplicate records (`409`), authentication errors (`401`), and MongoDB connectivity errors (`503`). It also preserves valid HTTP error statuses supplied by middleware.
- Frontend read requests use Axios `AbortSignal` cancellation. New browse and dashboard loads cancel earlier reads; edit, authentication, and image reads are cancelled when the relevant view or effect is cleaned up.
- Image object URLs are released when a modal closes, including when an image request finishes after cleanup.
- Write requests are not cancelled on navigation.

---

## Cloud Deployment (Vercel + Render + MongoDB Atlas)

### 1. Database — MongoDB Atlas
- Ensure your cluster is active and **Network Access** allows your Render service to connect. Restrict access to the required hosts where possible.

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
  - `BREVO_API_KEY` and `EMAIL_FROM` if email notifications are required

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
- **Atlas `ServerSelectionError` / timeout**: Check that the cluster is running and that the required application host is allowed under Atlas → **Network Access**.
- **Admin login says invalid credentials**: Confirm `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env`, then run `npm run seed:admin` in `server/`.

---

## Demo

Demo screenshots are not currently included.

---

## Improvements verified in the current project

- **Submission privacy:** Public submission responses no longer include the stored report. Duplicate idempotency-key responses are generic and omit report type and email-delivery status.
- **HTTP errors:** Oversized JSON bodies return `413`; the error handler preserves valid HTTP statuses supplied by middleware.
- **Stale frontend reads:** Axios read requests are cancelled when superseded or when their view is cleaned up, and late image object URLs are released.

---

## Known Limitations

- There are no student accounts or private student report dashboards, and student identity is not verified.
- The application supports a single admin role.
- Public images are accessible by report ID; image contents should not include sensitive information.
- Item listing endpoints do not provide page-based pagination. Without a `limit`, they can return all matching reports.
- Submission emails are sent during the API request rather than through a background queue, so a slow provider can delay a response. Admins can retry failed notifications.
- The admin JWT is stored in browser local storage.
- The backend test suite does not use a live MongoDB instance, and the frontend has no separate automated test runner configured.

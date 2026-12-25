# Smart Lost and Found Management System (CampusFind)

**VTU 3rd Semester Community Project (1BCP308)** — Department of Computer Science & Engineering.

CampusFind is a full-stack web application designed to replace scattered WhatsApp groups, physical notice boards, and informal inquiries with a centralized, privacy-aware platform for reporting lost and found belongings, discovering rule-based matches, and verifying ownership claims.

---

## Key Features

- **Authentication & Role-Based Access Control:** JWT authentication with `bcryptjs` password hashing, user registration/login, profile management, and protected Admin routes.
- **Lost & Found Reporting:** Validated forms for reporting lost or found items with categories, incident dates, campus location text, optional interactive **Leaflet / OpenStreetMap** pin selection, and image uploads (Cloudinary with local `/uploads` development fallback).
- **Privacy-First Anti-Fraud Design:** Private identifying characteristics on `found` items are hidden from public API responses so fraudulent claimants cannot copy distinguishing details.
- **Search, Filter & Pagination:** Full-text keyword search, category, location, date, and lost/found type filters with sorting and pagination.
- **Transparent Rule-Based Matching Engine:** Compares opposite-type reports (`lost` vs `found`) using configurable weights:
  - Category similarity: **30%**
  - Item name similarity: **30%**
  - Description keyword overlap: **20%**
  - Location & coordinate proximity: **15%**
  - Date proximity: **5%**
  - Displays match percentage and human-readable reasons. *(Rule-based scoring, not machine learning.)*
- **Ownership Claim Workflow:** Users submit distinguishing features and private proof. Administrators review claims, add remarks, approve with handover confirmation (marking the item `returned`), or reject with a reason.
- **In-App Notifications:** Real-time unread notification badge and dropdown for match discoveries, new claims, claim approvals/rejections, and status updates.
- **Administrator Dashboard:** Live platform statistics, claim review queue, report moderation, user activation/deactivation, and category management.

---

## Technology Stack

- **Frontend:** React.js, Vite, Tailwind CSS, React Router, Lucide React, Axios, Leaflet (OpenStreetMap)
- **Backend:** Node.js, Express.js, Express Validator, Helmet, Express Rate Limit, Multer
- **Database:** MongoDB, Mongoose ODM
- **Authentication & Security:** JWT (`jsonwebtoken`), `bcryptjs`, CORS, MongoDB operator injection sanitization
- **Media:** Cloudinary (optional; falls back to `server/uploads/` in local development)

---

## Project Structure

```
university_project/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ItemCard, LocationMap, SkeletonCard, EmptyState, ProtectedRoute
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── layouts/            # MainLayout
│   │   ├── pages/              # Landing, Login, Register, ForgotPassword, Profile, UserDashboard, ReportItem, BrowseItems, ItemDetails, AdminDashboard
│   │   ├── services/           # Axios client & image URL resolver
│   │   ├── utils/              # Formatters & category constants
│   │   └── App.jsx
│   └── package.json
├── server/                     # Node.js + Express backend
│   ├── config/                 # MongoDB & Cloudinary configuration
│   ├── controllers/            # Auth, Item, Match, Claim, Notification, Admin controllers
│   ├── middleware/             # Auth/RBAC, Multer upload, Validation, Error handler
│   ├── models/                 # User, Item, Claim, Notification, Category schemas
│   ├── routes/                 # RESTful Express routers
│   ├── seed/                   # Realistic campus demonstration seed script
│   ├── services/               # Rule-based matching engine & notification helper
│   ├── tests/                  # Automated integration test suite (node:test)
│   ├── utils/                  # AppError & sanitization helpers
│   ├── app.js
│   ├── server.js
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup & Installation

### Prerequisites
- Node.js `v18+` (tested on `v22.22.3`)
- MongoDB `v7+` running locally (or a MongoDB Atlas connection string)

### 1. Configure Environment Variables

Copy `.env.example` values into `server/.env` and `client/.env`:

**`server/.env`**
```env
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/smart_lost_and_found
JWT_SECRET=replace_with_a_strong_random_jwt_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5001/api
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Demonstration Data

```bash
cd server
npm run seed
```

#### Local Development Demo Credentials
*(For local demonstration only)*
- **Admin:** `admin@campus.edu` / `Admin@1234`
- **Student:** `aarav.cse@campus.edu` / `Student@1234`

### 4. Run the Application

Open two terminals:

**Terminal 1 (Backend API):**
```bash
cd server
npm run dev
```
Server runs on `http://localhost:5001`.

**Terminal 2 (Frontend Vite Dev Server):**
```bash
cd client
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## API Documentation

Base URL: `http://localhost:5001/api`

### Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register a new user account |
| `POST` | `/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/auth/me` | Protected | Get current authenticated user |
| `PUT` | `/auth/profile` | Protected | Update name, phone, or profile image |
| `POST` | `/auth/forgot-password` | Public | Account recovery notice (requires SMTP if enabled) |

### Items & Discovery
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/items` | Public | Search, filter (`q`, `category`, `location`, `reportType`, `dateFrom`, `dateTo`), sort & paginate |
| `GET` | `/items/stats` | Public | Platform summary statistics |
| `GET` | `/items/categories` | Public | Active item categories |
| `GET` | `/items/dashboard/me` | Protected | Logged-in user dashboard statistics & recent reports |
| `GET` | `/items/:id` | Public | View item details (privacy-filtered for found items) |
| `POST` | `/items` | Protected | Create lost/found report (multipart image upload supported) |
| `PUT` | `/items/:id` | Owner / Admin | Update item report |
| `DELETE` | `/items/:id` | Owner / Admin | Delete item report |

### Matching
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/matches/:itemId` | Public | Rule-based potential matches with score breakdown & reasons |

### Claims
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/claims` | Protected | Submit ownership claim with private proof |
| `GET` | `/claims/my` | Protected | List claims submitted by user & claims on user's items |
| `GET` | `/claims/:id` | Authorized | View claim details (private proof restricted to claimant & admin) |
| `PATCH` | `/claims/:id/status` | Admin | Update claim status (`pending`, `under_review`, `approved`, `rejected`) & handover |

### Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/notifications` | Protected | Get user notifications and unread count |
| `PATCH` | `/notifications/:id/read` | Protected | Mark notification as read |
| `PATCH` | `/notifications/read-all` | Protected | Mark all notifications as read |

### Admin
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/admin/dashboard` | Admin | Platform metrics and recent activity |
| `GET` | `/admin/users` | Admin | List registered users |
| `PATCH` | `/admin/users/:id/toggle-status` | Admin | Activate or deactivate a user |
| `GET` | `/admin/items` | Admin | List all reports for moderation |
| `PATCH` | `/admin/items/:id/moderate` | Admin | Update item status/visibility or remove fraudulent reports |
| `GET` | `/admin/claims` | Admin | List all ownership claims with private proof |
| `POST` | `/admin/categories` | Admin | Add a new item category |
| `DELETE` | `/admin/categories/:id` | Admin | Delete an item category |

---

## Testing

The backend includes an automated integration test suite using Node's built-in `node:test` runner against a dedicated test MongoDB database (`smart_lost_and_found_test`).

Run all tests:
```bash
cd server
npm test
```

Covered test cases:
1. Successful user registration
2. Duplicate email registration (`409`)
3. Successful user & admin login
4. Invalid login credentials (`401`)
5. Lost item submission
6. Found item submission & privacy enforcement (hiding `identifyingCharacteristics`)
7. Multipart image upload
8. Item search (`?q=...`)
9. Category filtering (`?category=...`)
10. Rule-based matching suggestions
11. Claim submission
12. Claim approval & handover confirmation (`returned` status)
13. Claim rejection
14. Unauthorized admin access (`403`)
15. Item status updates
16. In-app notification listing and mark-as-read

---

## Limitations & Development Fallbacks

- **Image Uploads:** If `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are not set, uploaded images are stored locally in `server/uploads/` and served via `/uploads`.
- **Password Recovery Email:** SMTP email delivery is not configured by default in local development; `/forgot-password` informs users to contact the campus administrator unless SMTP environment variables (`SMTP_HOST`, `SMTP_USER`) are provided.

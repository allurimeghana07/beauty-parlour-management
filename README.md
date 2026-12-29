# Lumière Atelier — Beauty Parlour Appointment Management System

A complete, luxury full-stack web application for managing a modern beauty parlour & spa: customer bookings, real-time stylist availability, double-booking prevention, payments, offers, reviews, notifications, beautician workspace, and a full admin dashboard with analytics and reports.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide Icons, Recharts
- **Backend:** Python FastAPI, SQLAlchemy 2.x ORM, Pydantic v2, PyJWT, scrypt password hashing
- **Database:** MySQL 8.0+ / 9.x (`beauty_parlour_db`) — 13 normalized relational tables with primary keys, foreign keys, unique constraints, indexes, and timestamps

---

## Project Structure

```text
beauty-parlour-management/
├── frontend/
│   ├── public/images/          # High-resolution luxury salon editorial imagery
│   ├── src/
│   │   ├── components/         # Navbar, Footer, ServiceCard, BeauticianCard, UI kit
│   │   ├── context/            # AuthContext, SalonContext, ToastContext
│   │   ├── layouts/            # PublicLayout, DashboardLayout
│   │   ├── pages/              # All 19+ public, customer, beautician & admin pages
│   │   ├── services/           # Axios API client & formatters
│   │   ├── App.jsx             # Route registry with RBAC guards
│   │   └── main.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── core/               # config.py, security.py, deps.py
│   │   ├── database/           # connection.py, seed.py
│   │   ├── models/             # SQLAlchemy ORM models (13 tables)
│   │   ├── schemas/            # Pydantic v2 schemas
│   │   ├── services/           # Slot availability, double-booking lock, pricing, notifications
│   │   └── routers/            # auth, services, beauticians, appointments, customers, payments, reviews, offers, notifications, admin, public
│   ├── main.py
│   ├── requirements.txt
│   └── test_api.py             # 25 automated end-to-end API tests
├── database/
│   ├── schema.sql              # Complete MySQL DDL
│   └── seed.sql                # Sample data with valid scrypt password hashes
├── .env.example
└── README.md
```

---

## Database Setup (MySQL)

1. Ensure MySQL Server (8.0+ or 9.x) is running on `127.0.0.1:3306`.
2. Initialize the database and sample data using **either** MySQL CLI:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Or open `database/schema.sql` and `database/seed.sql` in **MySQL Workbench** and execute them in order.

> **Tip:** The FastAPI backend also auto-creates missing tables and seeds sample data on startup when connected to an empty `beauty_parlour_db` database!

3. Copy `.env.example` to `backend/.env` and update your MySQL credentials:

```bash
cp .env.example backend/.env
```

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=beauty_parlour_db
JWT_SECRET_KEY=replace-with-a-long-random-secret
```

---

## Running Backend & Frontend

### 1. Start the Backend (FastAPI)

```bash
cd beauty-parlour-management/backend
python3 -m venv --system-site-packages .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API Base URL: `http://127.0.0.1:8000/api`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (React + Vite)

In a separate terminal:

```bash
cd beauty-parlour-management/frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`

*(Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.)*

---

## Sample Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@lumiere.com` | `Admin@123` |
| **Beautician** | `ananya@lumiere.com` | `Beauty@123` |
| **Beautician** | `kavya@lumiere.com` | `Beauty@123` |
| **Customer** | `customer@lumiere.com` | `Customer@123` |

Active promotional codes you can test at checkout:
- `GLOW20` — 20% off orders above ₹1,500 (max ₹1,200)
- `BRIDAL2500` — ₹2,500 off orders above ₹10,000
- `LUMIERE500` — ₹500 off orders above ₹2,500

---

## Running Automated API Tests

```bash
cd beauty-parlour-management/backend
.venv/bin/python test_api.py
```

The test suite verifies 25 scenarios including:
- Customer registration & duplicate email rejection (`409`)
- JWT login & invalid password rejection (`401`)
- Role-based authorization (`401`/`403`)
- Promo code calculation & real-time slot availability
- Appointment booking, exact double-booking prevention (`409`), rescheduling, and cancellation reopening slots
- Admin confirmation → beautician completion → customer rating & review submission
- Admin KPIs, reports, CSV export, service CRUD, contact inquiries, and notifications

---

## Security Highlights

- Memory-hard **`scrypt`** password hashing with per-user cryptographic salt and constant-time comparison
- Signed **JWT** authentication & strict role-based route authorization (`customer`, `beautician`, `admin`)
- SQL injection protection via **SQLAlchemy ORM** parameterized queries
- Concurrency-safe **double-booking prevention** using row-level locking (`FOR UPDATE` on MySQL) + overlap validation
- **No card details are ever stored** — online payment flows are gateway-ready (`razorpay_sandbox` references only)
- Environment-based configuration via `.env`

---

## Key Frontend Routes

- `/` — Home (Editorial Luxury Landing)
- `/services` & `/services/:id` — Menu, Search, Filters & Service Details
- `/beauticians` — Master Specialists
- `/offers` — Active Promotions & Coupon Copy
- `/about` & `/contact` — Story & Concierge Inquiry Form
- `/login` & `/register` — Auth with Quick Demo Fill
- `/book` & `/booking-confirmation/:bookingId` — Multi-Step Live Booking & Printable Receipt
- `/customer/dashboard`, `/customer/appointments`, `/customer/profile` — Customer Portal
- `/beautician/dashboard`, `/beautician/availability` — Beautician Workspace
- `/admin/dashboard`, `/admin/services`, `/admin/appointments`, `/admin/customers`, `/admin/beauticians`, `/admin/schedules`, `/admin/offers`, `/admin/reviews`, `/admin/reports`, `/admin/settings` — Admin Management Suite

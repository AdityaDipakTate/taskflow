# TaskFlow — Full Stack Task Management Application

A production-ready Task Management App built with **React (Vite)**, **Node.js + Express**, and **PostgreSQL**.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                    React (Vite)                       │
│   AuthContext · ProtectedRoute · useTasks hook       │
│   Pages: Login / Register / Dashboard / TaskForm     │
└────────────────────┬─────────────────────────────────┘
                     │ Axios (withCredentials)
                     ▼
┌──────────────────────────────────────────────────────┐
│              Express API (Node.js)                    │
│                                                      │
│  Routes → Controllers → Services → Repositories     │
│                                                      │
│  Middleware: helmet · cors · rateLimit ·             │
│             cookieParser · authenticate · validate   │
└────────────────────┬─────────────────────────────────┘
                     │ pg (Pool)
                     ▼
┌──────────────────────────────────────────────────────┐
│                  PostgreSQL                           │
│         Tables: users, tasks                         │
│         Indexes, FK constraints, triggers            │
└──────────────────────────────────────────────────────┘
```

### Backend Layers

| Layer | Responsibility |
|---|---|
| **Routes** | URL mapping + middleware chain |
| **Controllers** | HTTP req/res only, delegates to services |
| **Services** | Business logic, throws domain errors |
| **Repositories** | All SQL queries, parameterized only |
| **Middleware** | Auth, validation, error handling |
| **Utils** | JWT helpers, AES crypto, response format |

---

## Security Implementation

- **Passwords**: bcryptjs with 12 salt rounds
- **JWT**: Signed HS256, stored in `HttpOnly; Secure; SameSite` cookies — never in `localStorage`
- **SQL Injection**: 100% parameterized queries via `pg` placeholders (`$1, $2…`)
- **Input Validation**: express-validator on every route — strips, trims, type-checks
- **AES-256-CBC Encryption**: Task `description` field encrypted in API responses
- **Rate Limiting**: 200 req/15min global; 20 req/15min on `/auth/*`
- **Helmet**: Sets security headers (XSS, HSTS, Content-Type sniffing, etc.)
- **CORS**: Restricted to `CLIENT_URL` with credentials
- **Env Vars**: Zero hardcoded secrets — all via `.env`

---

## Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14
- npm ≥ 9

---

## Local Setup

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/taskflow.git
cd taskflow

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. PostgreSQL Database

```bash
# Create database
psql -U postgres -c "CREATE DATABASE taskflow;"

# Run schema (option A — migration script)
cd backend
cp .env.example .env      # fill in your DB credentials
npm run db:migrate

# Run schema (option B — manual)
psql -U postgres -d taskflow -f ../schema.sql
```

### 3. Environment Variables

**backend/.env**
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=taskflow
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your_super_secret_jwt_key_min_32_chars_long
JWT_EXPIRES_IN=7d

# AES keys — generate with:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
ENCRYPTION_KEY=<64-char hex>
ENCRYPTION_IV=<32-char hex>

CLIENT_URL=http://localhost:5173
COOKIE_SECRET=your_cookie_secret
```

**frontend/.env**
```env
VITE_API_URL=http://localhost:5000/api
VITE_ENCRYPTION_KEY=<same as backend ENCRYPTION_KEY>
VITE_ENCRYPTION_IV=<same as backend ENCRYPTION_IV>
```

### 4. Run

```bash
# Terminal 1 — Backend
cd backend && npm run dev
# → http://localhost:5000

# Terminal 2 — Frontend
cd frontend && npm run dev
# → http://localhost:5173
```

---

## API Documentation

All responses follow: `{ success, message, data?, meta? }`

### Auth

#### POST /api/auth/register
```json
// Request
{ "name": "Jane Smith", "email": "jane@example.com", "password": "Secret123" }

// Response 201
{
  "success": true,
  "message": "Account created successfully.",
  "data": { "user": { "id": "uuid", "name": "Jane Smith", "email": "jane@example.com" } }
}
```

#### POST /api/auth/login
```json
// Request
{ "email": "jane@example.com", "password": "Secret123" }

// Response 200
{
  "success": true,
  "message": "Logged in successfully.",
  "data": { "user": { "id": "uuid", "name": "Jane Smith", "email": "jane@example.com" } }
}
// Cookie: token=<jwt>; HttpOnly; Path=/
```

#### POST /api/auth/logout
```json
// Response 200
{ "success": true, "message": "Logged out successfully." }
```

#### GET /api/auth/me
```json
// Response 200
{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "..." } } }
```

---

### Tasks (all require auth cookie)

#### GET /api/tasks
Query params: `page`, `limit`, `status` (todo|in_progress|done), `search`

```json
// Response 200
{
  "success": true,
  "data": { "tasks": [ { "id": "uuid", "title": "...", "description": "<encrypted>", "status": "todo", "created_at": "..." } ] },
  "meta": { "total": 42, "page": 1, "limit": 10, "totalPages": 5, "hasNext": true, "hasPrev": false }
}
```

#### POST /api/tasks
```json
// Request
{ "title": "Build auth", "description": "JWT cookies", "status": "in_progress" }

// Response 201
{ "success": true, "message": "Task created.", "data": { "task": { ... } } }
```

#### PUT /api/tasks/:id
```json
// Request (any subset of fields)
{ "status": "done" }

// Response 200
{ "success": true, "message": "Task updated.", "data": { "task": { ... } } }
```

#### DELETE /api/tasks/:id
```json
// Response 200
{ "success": true, "message": "Task deleted." }
```

#### Error Response Shape
```json
// 400 Validation
{
  "success": false,
  "message": "Validation failed",
  "errors": [ { "field": "email", "message": "Invalid email address" } ]
}

// 401
{ "success": false, "message": "Authentication required. Please log in." }

// 404
{ "success": false, "message": "Task not found." }
```

---

## Deployment

### Backend → Render

1. Push backend to GitHub
2. Create new **Web Service** on [render.com](https://render.com)
3. Build command: `npm install`
4. Start command: `npm start`
5. Add all env vars from `backend/.env.example` in the Render dashboard
6. Set `NODE_ENV=production`
7. Add a **PostgreSQL** database on Render and copy the `DATABASE_URL`
8. Run migration: in Render shell → `npm run db:migrate`

### Frontend → Vercel

1. Push frontend to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Framework preset: **Vite**
4. Add env vars:
   - `VITE_API_URL=https://your-render-backend.onrender.com/api`
   - `VITE_ENCRYPTION_KEY=...`
   - `VITE_ENCRYPTION_IV=...`
5. Deploy

> **Important**: Update backend `CLIENT_URL` env var to your Vercel URL, and ensure `secure: true` cookies work (HTTPS required on both ends in production).

---

## Folder Structure

```
taskflow/
├── schema.sql
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── config/
│       │   └── database.js
│       ├── db/
│       │   └── migrate.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   └── task.controller.js
│       ├── services/
│       │   ├── auth.service.js
│       │   └── task.service.js
│       ├── repositories/
│       │   ├── user.repository.js
│       │   └── task.repository.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   └── task.routes.js
│       ├── middleware/
│       │   ├── auth.middleware.js
│       │   ├── validate.middleware.js
│       │   └── error.middleware.js
│       └── utils/
│           ├── crypto.js
│           ├── jwt.js
│           └── response.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/
        │   ├── axios.js
        │   ├── auth.js
        │   └── tasks.js
        ├── context/
        │   └── AuthContext.jsx
        ├── hooks/
        │   └── useTasks.js
        ├── utils/
        │   └── crypto.js
        ├── components/
        │   ├── layout/
        │   │   ├── Navbar.jsx / .module.css
        │   │   └── ProtectedRoute.jsx
        │   └── ui/
        │       ├── Button.jsx / .module.css
        │       ├── Input.jsx / .module.css
        │       ├── StatusBadge.jsx / .module.css
        │       ├── TaskCard.jsx / .module.css
        │       └── Pagination.jsx / .module.css
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx
            ├── TaskForm.jsx
            └── *.module.css
```

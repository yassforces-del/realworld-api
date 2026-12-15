# RealWorld API — Backend (Clean Architecture, Express, TypeScript & Prisma)

![CI Pipeline](https://github.com/yassforces-del/realworld-api/actions/workflows/ci.yml/badge.svg)

A production-ready REST API implementing the [RealWorld (Conduit) specification](https://netlify.app), built with **Clean Architecture (Ports & Adapters)**, strict **TypeScript**, **PostgreSQL**, and **Prisma**.

- **Live API:** `https://realworld-api-production-50deddab.up.railway.app/api`
- **Health / Quick Check:** `GET /api/tags`
- **OpenAPI Specification:** `docs/openapi.yaml`

---

## Architecture & Security Request Flow

```mermaid
flowchart LR
    Client["Client / Salesforce LWC"] -->|HTTPS| Proxy["Reverse Proxy (Railway)"]
    Proxy -->|"HTTP + X-Forwarded-For"| Security["Helmet + CORS + Rate Limiter"]
    Security --> Validation["Zod Validation (.strict)"]
    Validation --> Auth["JWT Auth & Anti-IDOR (403)"]
    Auth --> Service["Clean Architecture (Services & Repositories)"]
    Service --> DB[("PostgreSQL (Neon) via Prisma")]
```

---

## Why These Architectural & Technical Choices?

### 1. Hexagonal / Clean Architecture (`Domain` / `Infrastructure` / `Presentation`)
- **Why:** Business rules should never depend on Express, HTTP details, or Prisma. By isolating core entities and services inside `src/domain` and communicating with PostgreSQL through interfaces (`Ports`), the database or web framework can be swapped without touching business logic.
- **Dependency Injection (`app.ts`):** Repositories are instantiated and injected into services, which are then injected into controllers (`Repository -> Service -> Controller`).
- **Separation of `app.ts` and `server.ts`:** `app.ts` configures the Express instance without binding to a network port, allowing **Jest + Supertest** integration tests to run fast without port conflicts. `server.ts` handles database connection (`prisma.$connect()`) and graceful shutdown (`SIGTERM`/`SIGINT`).

### 2. Security & Data Protection
- **Anti-IDOR Authorization:** Ownership checks (`authorId === currentUserId`) are strictly enforced inside the domain services before any update or deletion (`403 Forbidden`), preventing Insecure Direct Object References.
- **Rate Limiting & Reverse Proxy Hardening:** Configured `app.set('trust proxy', 1)` for Railway/Nginx deployments alongside `express-rate-limit` (`authLimiter` for brute-force login protection and `apiLimiter` for global API abuse, returning `429 Too Many Requests`).
- **GDPR-Safe Structured Logging (`Winston`):** Custom recursive log sanitization automatically masks sensitive keys (`password`, `token`, `authorization`, `secret`) with `***REDACTED***` before writing to console or JSON log files.
- **Fail-Fast Environment Validation (`Zod`):** `src/config/env.ts` validates required variables (`DATABASE_URL`, `JWT_SECRET` >= 32 chars) at startup so the app never runs with misconfigured secrets.
- **HTTP Hardening:** Secured with `helmet` (CSP, HSTS, anti-clickjacking, `nosniff`), `cors`, `bcryptjs` password hashing, and stateless JWT authentication (`Authorization: Token <jwt>`).

### 3. Predictable Validation & Error Handling
- **Strict Request Validation (`Zod`):** Incoming bodies and query parameters are validated at the HTTP boundary via a generic `validate()` middleware using `.strict()` schemas to prevent Mass Assignment (`400 Bad Request`).
- **Centralized Error Middleware:** Custom `AppError` classes and a dedicated Prisma error mapper (`P2002` -> `409 Conflict`, `P2025` -> `404 Not Found`) translate all exceptions into the standard RealWorld `{ "errors": { "body": [...] } }` format.

### 4. Production Deployment & CI/CD
- **Multi-Stage Docker Build:** Separates TypeScript compilation (`builder` stage) from the lean Alpine production runtime (`npm ci --omit=dev`), reducing image size and attack surface.
- **Automated Migrations:** `npx prisma migrate deploy` runs safely before `npm start` on container startup.
- **GitHub Actions CI:** Every push and pull request runs `tsc --noEmit`, `eslint`, `jest --coverage`, and `npm run build` before Railway deploys to production.

---

## Testing Strategy

The test suite uses **Jest** and **Supertest** to validate critical layers without external dependencies:
- **Unit Tests (`*.spec.ts`):** Validate domain rules, slug generation, ownership authorization (`403 Forbidden`), and Prisma error mapping (`P2002` -> `409`, `P2025` -> `404`).
- **Integration Tests (`app.spec.ts`):** Test the HTTP pipeline end-to-end (`400` Zod validation, `401` JWT auth guard, `404` unknown routes, `429` rate limit) directly against `createApp()`.

---

## Project Structure

```text
src/
├── config/                  # Environment validation (Zod)
├── domain/                  # Pure business logic (framework-agnostic)
│   ├── errors/              # Custom AppError definitions
│   ├── models/              # Domain entities & DTOs
│   ├── ports/               # Repository & security interfaces
│   └── services/            # Core business rules & unit tests (*.spec.ts)
├── infrastructure/          # External adapters
│   ├── logging/             # Winston logger with sensitive data redaction
│   ├── mappers/             # Prisma-to-Domain mappers
│   ├── prisma/              # Prisma client, repositories & error handler
│   └── security/            # JWT & Bcrypt implementations
├── presentation/            # HTTP layer (Express)
│   └── http/
│       ├── controllers/     # Thin HTTP handlers
│       ├── middlewares/     # Auth, Rate Limiter, Zod validation & global error handler
│       ├── routes/          # Modular Express routers
│       └── schemas/         # Zod request validation schemas
├── app.ts                   # Express app wiring & dependency injection
├── app.spec.ts              # Supertest HTTP integration tests
└── server.ts                # Server startup & graceful shutdown
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** >= 20
- **PostgreSQL** >= 15 (or Docker)

### 1. Clone & Install
```bash
git clone https://github.com/yassforces-del/realworld-api.git
cd realworld-api
npm install
```

### 2. Configure Environment Variables
Create a `.env` file at the root of the project:
```env
NODE_ENV=development
PORT=3000
DATABASE_URL="postgresql://postgres:password123@localhost:5432/realworld_db?schema=public"
JWT_SECRET="your-super-secret-jwt-key-at-least-32-characters-long"
```

### 3. Setup Database & Run
```bash
npx prisma generate
npx prisma migrate dev
npm run dev
```
The API will be available at `http://localhost:3000/api`.

### Running with Docker Compose
```bash
docker-compose up --build
```

---

## Quick API Smoke Test (PowerShell / cURL)

Once the containers are running, you can test the full authentication and article creation flow:

**1. Register a new user & capture the JWT token:**
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"user":{"username":"yassine","email":"yassine@test.com","password":"Password123"}}'
```

**2. Create an article (Protected Route):**
```bash
curl -X POST http://localhost:3000/api/articles \
  -H "Content-Type: application/json" \
  -H "Authorization: Token <YOUR_JWT_TOKEN>" \
  -d '{"article":{"title":"My First Article","description":"API Test","body":"Content","tagList":["nodejs","typescript"]}}'
```

**3. Fetch a public profile:**
```bash
curl -X GET http://localhost:3000/api/profiles/yassine
```

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start development server with hot-reload (`tsx watch`) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production server (`node dist/src/server.js`) |
| `npm test` | Run Jest unit & integration tests with coverage |
| `npm run check:type` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |

---

## API Endpoints Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users` | No | Register a new user |
| `POST` | `/api/users/login` | No | Authenticate and receive JWT |
| `GET` | `/api/user` | Yes | Get current authenticated user |
| `PUT` | `/api/user` | Yes | Update current user profile |
| `DELETE` | `/api/user` | Yes | Delete current user account |
| `GET` | `/api/profiles/:username` | Optional | Get a user profile |
| `GET` | `/api/profiles/:username/followers` | Optional | Get followers of a user |
| `POST` | `/api/profiles/:username/follow` | Yes | Follow a user |
| `DELETE` | `/api/profiles/:username/follow` | Yes | Unfollow a user |
| `GET` | `/api/articles` | Optional | List articles (filter by tag, author, pagination) |
| `GET` | `/api/articles/feed` | Yes | Get articles from followed authors |
| `GET` | `/api/articles/:slug` | Optional | Get single article by slug |
| `POST` | `/api/articles` | Yes | Create an article |
| `PUT` | `/api/articles/:id` | Yes | Update own article |
| `DELETE` | `/api/articles/:id` | Yes | Delete own article |
| `POST` | `/api/articles/:slug/favorite` | Yes | Favorite an article |
| `DELETE` | `/api/articles/:slug/favorite` | Yes | Unfavorite an article |
| `GET` | `/api/articles/:slug/comments` | Optional | Get comments for an article |
| `POST` | `/api/articles/:slug/comments` | Yes | Add a comment to an article |
| `PUT` | `/api/comments/:id` | Yes | Update own comment |
| `DELETE` | `/api/comments/:id` | Yes | Delete own comment |
| `GET` | `/api/notifications` | Yes | List user notifications |
| `GET` | `/api/notifications/unread` | Yes | Get unread notifications |
| `PUT` | `/api/notifications/read-all` | Yes | Mark all notifications as read |
| `PUT` | `/api/notifications/:id/read` | Yes | Mark a single notification as read |
| `DELETE` | `/api/notifications/:id` | Yes | Delete a notification |
| `GET` | `/api/tags` | No | Get all unique tags |

---

## License

ISC — Built by **Yassine Gouglou**

# Production Order Dashboard

A manufacturing order management prototype built with Vue 3, Pinia, Express and SQLite. 

From the repository root:

```sh
npm install
npm run seed
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:3000; Vite proxies `/api` to it. Seed is optional and only inserts sample data into an empty database. Data persists in `backend/data/orders.sqlite`.

To run a production-style single-server build:

```sh
npm run build
npm start
```

Open http://localhost:3000. Set `DB_PATH` to a persistent writable path when deploying. `PORT` controls the backend port (the development proxy assumes 3000).

## API

| Method | Path | Result |
|---|---|---|
| GET | `/api/orders?page=1&limit=20&status=Pending&search=bracket` | Paginated items, total, page, limit; filters optional |
| POST | `/api/orders` | 201, created order |
| PATCH | `/api/orders/:id` | 200, updated order |
| GET | `/api/orders/stats` | Global status counts |
| GET | `/api/health` | Health response |

Create body: `{"productName":"Steel bracket","quantity":100,"dueDate":"2027-01-15"}`. Update body: `{"status":"In Progress"}`. Errors use `{"error":"message"}` with 400 for validation, 404 for missing resources, 409 for invalid transitions or competing updates, 413 for oversized requests, and 500 for unexpected errors. List results are sorted by due date and ID for stable ordering.

## Architecture and technical decisions

```text
Vue components → Pinia store → fetch /api
                                  ↓
                          Express HTTP layer
                                  ↓
                       Service + domain validation
                                  ↓
                       SQLite repository + indexes
```

Vue 3 and Pinia are the requested stack; Vite provides a lightweight development server. Native fetch and CSS avoid unnecessary dependencies. Express handles HTTP routing; services enforce business rules independently of HTTP, and a repository encapsulates SQL. SQLite provides persistence without external infrastructure. Node's built-in SQLite and test runner reduce setup overhead. JavaScript was chosen for prototype simplicity instead of TypeScript; typed contracts and runtime schema tooling would be useful as the team grows. Parameterized SQL protects against injection. The repository initializes the schema and indexes automatically; `backend/src/repository.js` contains the schema and `seed.js` provides sample data.

## Assumptions and trade-offs

- Single tenant and a trusted local manager; authentication and authorization are not implemented. Do not expose publicly without security controls.
- Order IDs are UUIDs. Quantity is an integer from 1 to 1 billion. Dates are calendar dates in YYYY-MM-DD format; past dates are permitted to represent overdue work. Priority uses UTC days for reproducibility.
- Orders begin Pending, then move to In Progress, then Completed. Repeating the same status is accepted; skipping or reversing is rejected. This is a proposed manufacturing workflow, not an explicit requirement.
- The priority score is a deterministic mock, not trained AI: 70% deadline urgency over a 14-day window plus 30% quantity relative to 1,000 units, clamped to 0–100. Completed orders have score zero. Thresholds are illustrative and need domain calibration.
- The list is paginated server-side, with a maximum page size of 100. Search matches product name or order ID. Global counts are separate from filtered results.
- Responsive layouts, labeled form inputs, keyboard focus indicators, semantic table headings and live status/error messages are included; formal accessibility auditing is outstanding.

## Scaling and future improvements

Indexes on due date and status/due date help the database retrieve bounded pages. SQLite WAL allows concurrent readers, but synchronous queries block the Node event loop and writes are serialized. For higher concurrency, migrate the repository to PostgreSQL with pooled asynchronous connections, migrations, and tenant-scoped indexes. Replace deep offset pagination with cursors and substring searches with full-text or trigram indexes. Track query latency, throughput and database contention before optimizing. Cache frequently requested aggregate counts with short TTLs or event-driven invalidation; avoid caching mutable order state without consistency controls.

Deploy stateless API replicas behind a load balancer and use a shared database. Keep order ownership within the order module. If organizational boundaries or load justify microservices, extract the order service behind a versioned API with its own database, and publish order-created/status-changed events using a transactional outbox. Consumers should be idempotent, with retries and dead-letter handling. Introduce authentication, role-based permissions, tenant isolation, audit trails, rate limits, observability and backups before production. Avoid splitting services until there is a measurable benefit.

## Testing

```sh
npm test
npm run build
```

Domain unit tests cover valid creation, quantities, calendar validation, status transitions, priority and pagination. Repository/service integration tests use isolated in-memory SQLite and cover creation, listing, filtering, updates and stale writes. HTTP integration tests cover actual Express request/response behavior. CI runs tests and a frontend build. To manually verify the browser: create an order, refresh to verify persistence, advance both statuses, try invalid inputs, filter and paginate, then navigate using Tab/Enter at mobile and desktop sizes. Add Vue component tests and browser end-to-end tests as next steps.

Generation-environment verification: eight dependency-free domain/service tests passed. npm registry DNS resolution failed (EAI_AGAIN), so Express HTTP tests, dependency installation, frontend compilation and browser checks were not executed here. No lockfile was generated; after successful local installation commit package-lock.json and change CI installation to `npm ci`. No deployment or public repository has been created.


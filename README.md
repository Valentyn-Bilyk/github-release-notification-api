# GitHub Release Notification API

A robust, background-scanning Node.js monolith service that allows users to subscribe to GitHub repositories and receive email notifications when a new release is published.

## Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js ("Thin" framework as per requirements)
- **Database:** PostgreSQL (with `pg` and `node-pg-migrate`)
- **Background Jobs:** `node-cron`
- **Testing:** Jest (Unit tests with mocked DB/Network)
- **Infrastructure:** Docker & Docker Compose

---

## Architectural Decisions & Highlights

### 1. Security & Double Opt-in (Double-Token System)
To prevent malicious subscriptions and spam, the system implements a strict Double Opt-in flow.
- `POST /api/subscribe` creates an inactive user state and generates two secure cryptographic tokens: a `confirmToken` (expires in 24h) and an `unsubscribeToken` (never expires).
- The subscription is only activated (`is_active = true`) upon validating the `confirmToken`.

### 2. Database Integrity (ACID Transactions)
All critical state changes (like confirming a subscription and deleting the used token simultaneously) are wrapped in `BEGIN ... COMMIT` SQL transactions using a dedicated database client. If any step fails, the entire transaction rolls back (`ROLLBACK`), preventing orphan data or connection leaks.

### 3. Optimized Background Scanner (N+1 Query Prevention)
The `ScannerService` runs a cron job every 5 minutes to detect new releases. Instead of querying the GitHub API for every single user (which would quickly exhaust rate limits), it:
1. Fetches only `DISTINCT` active repositories from the database.
2. Checks the GitHub API **once** per repository.
3. Notifies only the users whose `last_seen_tag` differs from the newly fetched tag (or is `NULL` for new subscribers).
*Note: A mutex lock (`isScanning`) prevents overlapping cron jobs from exhausting memory or DB pools if a scan takes longer than the cron interval.*

### 4. Resilient GitHub API Handling
The system gracefully handles external API failures. If the scanner hits a `429 Too Many Requests` (Rate Limit) from GitHub, it uses a hard `break` to immediately abort the current cycle, protecting the application from being IP-banned.

### 5. Seamless Database Migrations
Database schema is version-controlled using `node-pg-migrate`. Migrations automatically run on startup (or can be executed manually), ensuring the database state is always predictable. An `alterColumn` migration was specifically used to natively support `NULL` expiration dates for unsubscribe tokens.

---

## How to Run Locally

### Using Docker (Recommended)
This is the easiest way to start the entire system (API + Database).
1. Ensure Docker and Docker Compose are installed on your machine.
2. Run the environment:
   ```bash
   docker-compose up -d --build
   ```
3. The API will be available at `http://localhost:3000`.

### Local Development (Manual Setup)
1. Start only the PostgreSQL database via Docker:
   ```bash
   docker-compose up -d db
   ```
2. Install Node.js dependencies:
   ```bash
   npm install
   ```
3. Run database migrations to build the schema:
   ```bash
   npm run migrate:up
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

---

## Running Tests

Unit tests are written with **Jest**, focusing on isolating the core business logic. Database connection pools (`pg`) and external network calls (`fetch`) are heavily mocked. This ensures tests run blazingly fast and without requiring an active internet connection or a running database.

To run the test suite:
```bash
npm run test
```

---

## API Endpoints Overview
*(Matches the provided Swagger documentation contracts)*

- `POST /api/subscribe`
  - Subscribes an email to a repo (format: `owner/repo`).
  - Returns confirmation and unsubscription tokens (for testing purposes).
- `GET /api/confirm/{token}`
  - Confirms the email subscription and activates it.
- `GET /api/unsubscribe/{token}`
  - Unsubscribes the user from notifications and removes the record.
- `GET /api/subscriptions?email={email}`
  - Returns a list of all active repository subscriptions for a given email.

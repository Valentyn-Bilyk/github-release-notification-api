# GitHub Release Notification API

A backend service that allows users to subscribe to email notifications about new releases of chosen GitHub repositories.

## Tech Stack

- **Node.js + Express** (Thin REST API approach)
- **PostgreSQL** (Database)
- **node-pg-migrate** (Database migrations)
- **Docker & Docker Compose** (Containerization)

## How to run locally

1. **Clone the repository:**

   ```bash
   git clone <your-repo-url>
   cd github-release-notification-api
   ```

2. **Set up environment variables:**
   Create a `.env` file in the root directory and add the following:

   ```env
   PORT=3000
   NODE_ENV=development
   DATABASE_URL=postgresql://github_notifier_user:github_password@localhost:5432/github_db
   ```

3. **Start the Database via Docker:**

   ```bash
   docker-compose up -d db
   ```

4. **Install dependencies and run migrations:**

   ```bash
   npm install
   npm run migrate:up
   ```

5. **Start the API server (Development mode):**
   ```bash
   npm run dev
   ```
   The server will run at `http://localhost:3000`. You can check the health status at `http://localhost:3000/health`.

_(To run the entire system including the API in Docker, you can simply use `docker-compose up -d` after updating the `DATABASE_URL` host in `.env` to `db`)._

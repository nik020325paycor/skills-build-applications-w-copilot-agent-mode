# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: React components fetch from `/api/` endpoints with loading/empty/error states; Vite proxies to Express on 8000; mocked in tests, integrated via real API once backend ready.
- Logic tier decision: Express routes delegate to `octofitService.ts` functions; each service function handles validation and business logic; invalid input returns deliberate 4xx (never 500 from cast errors); all routes wrapped in try-catch.
- Data tier decision: Mongoose schemas enforce required fields and types; seed function uses upserts to reconcile existing demo data without clearing user records; demo users remain linked to Octocats/Robocats unless moved.
- Activity tracking approach: `createActivity()` validates userId/teamId exist and are well-formed IDs, calculates points from minutes, sets `occurredAt` to now; `listActivities()` returns all; rejected invalid input returns 4xx.
- Team management approach: `createTeam()` requires name (400 if missing), accepts optional mascot and members array; `listTeams()` returns all with populated member IDs.
- Leaderboard approach: `getLeaderboard()` aggregates Activity documents by team, sums points, orders descending, computes 1-based rank, returns `{teamName, totalPoints, rank}` per team.
- Workout suggestions approach: `suggestWorkouts(userEmail)` finds user by email (4xx if not found), ranks Workout records by fitness goal match, returns sorted suggestions with human-readable reason (e.g., "Matches your endurance goal and recent run activity").

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — validates Mongoose schemas and seed function idempotency. Failing because seed() incomplete (doesn't create Activities and Workouts).
- API command: `npm run test:api --prefix octofit-tracker/backend` — validates all 4 API endpoints and their business logic. Failing because service functions throw 501 (not implemented): createActivity, createTeam, getLeaderboard, suggestWorkouts.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — validates React components render API responses correctly and handle loading/error states. Passes when API contracts work (mocked in tests).
- Backend build command: `npm run build --prefix octofit-tracker/backend` — compiles TypeScript; must pass before each commit to ensure type safety.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — compiles and bundles React; must pass to verify all components are valid.

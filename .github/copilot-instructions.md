# Copilot Instructions for AI Agents

## Project Architecture
- **Monorepo**: Two main apps—`backend` (Node.js/Express/PostgreSQL) and `frontend` (React/TypeScript, Create React App)
- **Backend**: REST API under `/api/*` (see `backend/app.js`), direct SQL (no ORM), PostgreSQL DB
- **Frontend**: Communicates via `src/services/api.js` (Axios), uses React context for state, TypeScript for types

## Developer Workflows
### Backend
- Start: `npm start` or `npm run dev` (nodemon) in `backend/`
- DB setup: `npm run init-db` (runs `scripts/initDatabase.js`, tries common passwords, creates tables, seeds data)
- Config: `.env` or `backend/config/env.js`
- Main entry: `backend/app.js` (API), `backend/server.js` (alt/test server)

### Frontend
- Start: `npm start` in `frontend/`
- Build: `npm run build`
- Test: `npm test`

## Project Conventions & Patterns
### Backend
- **Controllers**: One per entity in `controllers/` (e.g., `articleController.js`)
- **Models**: Structure only, in `models/` (not ORM)
- **Routes**: In `routes/`, mapped in `app.js`
- **DB Access**: `config/database.js` (uses `pg` Pool)
- **Error Handling**: Centralized Express middleware (`middleware/errorHandler.js`)
- **Auth**: JWT via `jsonwebtoken`, middleware in `middleware/auth.js`
- **Scripts**: DB and diagnostic scripts in `scripts/` (e.g., `initDatabase.js`, `diagnose.js`)

### Frontend
- **API Calls**: All via `src/services/api.js` (Axios, auto-injects JWT from `localStorage`)
- **State/Context**: In `src/context/` (e.g., `AuthContext.tsx`)
- **Component Organization**: By domain (`dashboard/`, `forms/`, `lists/`, `reports/`)
- **Types**: In `src/types/`

## Integration Points
- **API Base URL**: `http://localhost:5000/api` (see `api.js`)
- **Auth**: JWT in `localStorage` as `authToken`, auto-attached to requests
- **DB**: PostgreSQL, config in `.env` or `env.js`, auto-created/seeded by scripts

## Project-Specific Notes
- **DB Init**: `initDatabase.js` tries multiple passwords for local dev
- **REST Endpoints**: All major entities have RESTful endpoints (see `app.js`, `api.js`)
- **Error Handling**: 401 triggers frontend logout
- **No ORM**: SQL written directly in controllers

## Examples
- **Add new entity**:
  1. Create model, controller, and route in backend
  2. Add API methods in `api.js`
  3. Add UI in `src/components/` or `src/pages/`
- **Update DB schema**: Edit `initDatabase.js`, re-run `npm run init-db`

---
For more, see `backend/app.js`, `frontend/src/services/api.js`, and `backend/scripts/initDatabase.js`.

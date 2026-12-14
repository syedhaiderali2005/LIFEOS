# LIFEOS — MongoDB Atlas edition

A clean frontend/backend monorepo. The frontend and backend are separate workspaces under one root folder. MongoDB Atlas is the only application database; Mongoose is used by the Express API. No PostgreSQL, Drizzle, Docker, or DATABASE_URL is required.

## Requirements
- Node.js 20.9+ (Node 22 LTS recommended)
- npm 10+
- MongoDB Atlas cluster and database user

## Setup (Windows PowerShell)
1. Extract this folder somewhere, e.g. `C:\htmlcss project\LIFEOS`.
2. Open PowerShell in the root `LIFEOS` folder.
3. Run `Copy-Item .\backend\.env.example .\backend\.env` and `Copy-Item .\frontend\.env.local.example .\frontend\.env.local`.
4. Edit `backend\.env`: set the Atlas `MONGODB_URI` and two different random JWT secrets (at least 32 characters each). URL-encode special characters in the Atlas password. In Atlas Network Access, allow your current IP.
5. Run `npm.cmd install` once at the root.
6. Run `npm.cmd run check` and `npm.cmd test`.
7. Run `npm.cmd run dev`.
8. Open `http://localhost:3000`; API health: `http://localhost:5000/api/v1/health`.

## Architecture
- `frontend/`: Next.js app, browser-facing UI; rewrites `/api/v1/*` to Express.
- `backend/`: Express API, authentication, validation, Mongoose models and Atlas connection.
- `backend/.env`: secrets and MongoDB URI. Never commit it.

## Current implemented foundation
- Email/password registration and login with bcrypt password hashing and signed JWT access tokens.
- User-scoped resource CRUD for tasks, goals, projects, events, habits, notes, memories, learning, career, wellness and finance.
- MongoDB user ownership filters on every resource read/update/delete.
- Basic responsive dashboard, status updates and deletion.
- Health endpoint, security headers, CORS, request body limit, auth rate limit and input validation.

## Important scope note
This is a clean, runnable foundation, not a claim that every planned LifeOS intelligence module (LifeGraph, LifeTwin, LifePilot, LifeRadar, document extraction, notifications, billing, integrations) is fully implemented. Those require subsequent module-by-module implementation and tests. No software can be guaranteed bug-free; run the checks and verify your own Atlas credentials/network before production use.

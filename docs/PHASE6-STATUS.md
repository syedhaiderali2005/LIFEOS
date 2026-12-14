# LIFEOS Phase 6 — Growth Center

## Included in this release
- Private Growth Center dashboard section integrated into the existing LIFEOS navigation.
- Three record categories: skills, learning plans, and opportunities.
- Authenticated, user-scoped MongoDB CRUD API at `/api/v1/growth`.
- Search, progress (0–100), status, priority, target date, reference URL, and tags.
- Zod request validation, ObjectId validation, per-user query scoping, rate limiting, and frontend loading/error/empty states.
- Responsive UI, progress indicators, and reduced-motion support.
- Navigation label `Phase 5` is renamed to `Life Domains`; Phase 5 workspace remains available.

## API
- `GET /api/v1/growth?kind=skill|learning|opportunity&q=...&limit=100`
- `POST /api/v1/growth`
- `PATCH /api/v1/growth/:id`
- `DELETE /api/v1/growth/:id`

All endpoints require the existing bearer-token authentication. Records are scoped by `userId` from the authenticated request, never from request body input.

## Not included / not claimed
- No automatic job applications, external opportunity scraping, course-provider sync, or third-party account connections.
- No AI-generated recommendations are presented as live; these require a separately configured provider workflow and approval design.
- No OCR, external credential storage, or shared-family access.

## Verification
- JavaScript syntax checks pass for the new route, model, component, dashboard entry point, and backend app.
- Full backend tests and Next.js production build could not be completed in the patch-building environment because its dependency tree was incomplete (missing `jsonwebtoken`, `supertest`, and `dotenv/config`). Run the included commands on the existing Windows project after installation; do not run `npm audit fix --force`.
- Live MongoDB persistence and browser interactions must be verified in the user's local environment.

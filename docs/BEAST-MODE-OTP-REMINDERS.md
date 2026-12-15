# LIFEOS Beast Mode — OTP and Reminders

## Email OTP provider

LIFEOS sends login verification codes through the Resend email API. Create a Resend account, verify a sender domain, and add these variables to the **backend** Vercel project for Production (and Preview if used):

- `RESEND_API_KEY`: Resend API key. Keep it private.
- `EMAIL_FROM`: A sender on the verified domain, e.g. `LIFEOS <auth@your-verified-domain.com>`.

Do not put either value in the frontend project or commit them to Git. Login now requires a six-digit code sent by email. Codes expire after 10 minutes, are stored only as an HMAC digest, and allow at most five verification attempts. Resend is throttled to one request per minute. If email delivery is not configured, login returns a safe configuration error and does not create a session.

After adding variables, redeploy the backend.

## Frontend-to-backend proxy

In the **frontend** Vercel project set the Production environment variable:

- `BACKEND_INTERNAL_URL=https://lifeosbackend-seven.vercel.app`

The existing Next.js rewrite forwards `/api/v1/*` to the backend. Redeploy the frontend after changing the variable.

## CORS

In the **backend** Vercel project set:

- `CLIENT_ORIGIN=https://lifeos-frontend-orcin.vercel.app`

The production browser uses the frontend's same-origin Next.js proxy. Keep refresh-cookie settings unchanged; the cookie is HTTP-only and scoped to `/api/v1/auth`.

## Reminder behavior

The workspace creates personalized in-app reminders from the signed-in user's own resources: overdue items, due-today items, items due in the next seven days, and high/urgent-priority items. The bell panel tracks read state per user in that browser. Optional browser notifications can be enabled by the user; browser alerts are generated for overdue and due-today items while the LIFEOS app is open and permission is granted. This client-side feature is not a guaranteed background push service when the browser is closed.

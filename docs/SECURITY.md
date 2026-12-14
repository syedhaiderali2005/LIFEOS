# Security baseline
Passwords are bcrypt-hashed. JWT secrets are required and length-checked. Resource operations are scoped by authenticated user ID. Auth routes are rate-limited; Helmet, CORS allowlisting, JSON size limits and Zod validation are enabled. Use HTTPS, rotate secrets, configure Atlas IP access and backups, and review the deployment threat model before production.

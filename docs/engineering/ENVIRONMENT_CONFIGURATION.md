# Environment configuration and secrets

Keep `.env.example` in version control with names and safe placeholders only. Validate required environment variables at startup and fail fast when mandatory configuration is missing.

## Expected configuration groups
- Runtime: `NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `API_BASE_URL`.
- Database: `MONGODB_URI`.
- Authentication: session signing/refresh secret(s), cookie domain/security settings, password-hash parameters.
- Email: provider host/API key, from address and verification URL.
- Storage: provider endpoint, bucket, access key, secret key and public/CDN base URL.
- Analytics: PostHog project key/host; never server-side secret in the client bundle.
- Monitoring: Sentry DSN or equivalent; environment/release identifier.
- Security: CORS allowlist, trusted proxy setting, rate-limit configuration.

## Rules
- Never commit real `.env` files or production secrets.
- Use separate credentials per environment.
- Rotate compromised credentials immediately.
- Do not expose server-only keys through `VITE_*` variables.
- Document which variables are required vs optional and which component reads them.
- Provide safe local-development defaults only for non-secret values.

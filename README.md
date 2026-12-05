# Chorezy website

Official public website and United States launch waitlist for [Chorezy](https://chorezy.com).

## What lives here

- Chorezy marketing and waitlist experience
- United States ZIP-code qualification
- Vercel IP-country gate for the United States launch market
- Safety, privacy, and waitlist-terms pages
- Legacy verification, reset, and invitation deep-link compatibility
- Versioned email artwork served from `/email/v1/` for backend templates
- Next.js route handler for writing to the existing Supabase `choreify_waitlist` table
- Cached aggregate endpoint for the public U.S. waitlist count
- Canonical metadata, Open Graph tags, JSON-LD, `robots.txt`, and `sitemap.xml`

The legacy database table and `CF-XXXXXX` referral format are intentionally retained so existing records and database constraints do not need to move. Public branding uses Chorezy.

## Local development

```bash
npm install
npm run dev
```

To exercise the waitlist route locally, copy the environment template and start Next.js:

```bash
cp .env.example .env
npm run dev
```

Never commit `.env` or Supabase service-role credentials.

## Production environment variables

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Existing Revolvo Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only insert access for the waitlist function |
| `REFERRAL_SALT` | Secret salt for deterministic legacy-compatible `CF-` referral codes |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public Turnstile widget key for the website forms |
| `TURNSTILE_SECRET_KEY` | Matching server-only key for validating waitlist submissions |
| `SUPABASE_ANON_KEY` | Optional; reserved for future public read-only features |
| `NEXT_PUBLIC_API_BASE_URL` | Optional until the public site calls the Chorezy API; normally `https://api.chorezy.com` |
| `NEXT_PUBLIC_CHOREZY_ADMIN_API_URL` | Staff API address: `https://api.chorezy.com/api/v1` |
| `NEXT_PUBLIC_STAFF_SUPABASE_URL` | Existing staff Supabase project URL; must match the backend authority |
| `NEXT_PUBLIC_STAFF_SUPABASE_ANON_KEY` | Public anonymous key for staff sign-in; never use a service-role or secret key |

Use a Managed Turnstile widget that allows `chorezy.com` and `www.chorezy.com`.
The waitlist requires a valid `waitlist` action token before it accesses Supabase.

The staff workspace is at `https://chorezy.com/admin/`. Its three public settings
are compiled into the browser build, so changing them requires a rebuild.
The production settings and login entry were corrected on December 4, 2026 by
rebuilding the existing website deployment. No staff credentials belong in the
browser bundle. Sign-in checks the existing Supabase `is_admin` authority and
the backend enforces staff permissions; public configuration grants no access.
The owner selected WireGuard plus password for staff access. The live proxy
restricts staff paths on the canonical, QA and legacy API hosts. The coordinated
backend candidate serves QA and retains server-managed permissions and action audits;
one final authorized report-response check remains before launch. The console
uses the backend's `stepUpVerified` result without representing VPN access as MFA.

On the configured Windows staff PC, connect `revolvotech-admin` and run
`powershell -ExecutionPolicy Bypass -File scripts/open-staff-console.ps1`.
It opens a dedicated Chrome profile and sends the API hostnames through
`10.77.0.1` with normal HTTPS verification. It needs no administrator access,
does not edit system DNS or the hosts file, and retains the normal staff login.
If Chrome asks for local-network access, allow it for `https://chorezy.com` in
this staff profile; the normal permission is required for its private API route.
See [Chrome's local-network permission guide](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access).
The private API mapping is specific to this operator setup; new peers require
their own reviewed VPN/proxy admission. The website remains public.

## Deployment

1. Import `RevolvoTech/ih-web-react-chorezy` into Vercel.
2. Set the variables above in the production environment.
3. Add `chorezy.com` and `www.chorezy.com` to the production environment.
4. Add the DNS records Vercel supplies and choose the preferred canonical domain.
5. Confirm `/api/waitlist/`, `/robots.txt`, `/sitemap.xml`, and the four public pages after deployment.
6. Enable Web Analytics in the Vercel project dashboard.

Vercel deploys the Next.js route handler at `/api/waitlist/` and provides the
`x-vercel-ip-country` header used by the United States launch gate.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
node --test scripts/test-admin-api.mjs
node --experimental-strip-types --test scripts/test-staff-access.mts
```

Next.js pre-renders the indexed pages and generates the robots and sitemap routes. The build fails if legacy Choreo/Choreify domains or names leak into indexed SEO output.

## Backend domain

The public API is live at `https://api.chorezy.com`. Caddy routes that domain to
the Chorezy backend managed by the shared VPS platform repository.

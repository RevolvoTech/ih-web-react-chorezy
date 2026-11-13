# Account deletion request integration

This implements request intake and review. It does **not** erase accounts, mark
deletion complete, send completion messages, or satisfy the full deletion/store
acceptance gate by itself. The public page is `/account-deletion/`; staff review
is `/admin/deletions/`. These changes have only been exercised locally.

## Shared request and compatibility

The Flutter app's nested Account settings entry and this website use
`https://api.chorezy.com/api/v1/account-deletion`. The companion backend source
is in `choreo/ih-app-express-chorezy` on `qa`; publishing the website or app does
not install that backend dependency.

| Operation | Contract |
| --- | --- |
| `GET /api/v1/account-deletion` | Authenticated own-account status. Requires `success: true`, `data.contract: account_deletion_v1` and an explicit `data.request`, including `null` for confirmed absence. |
| `POST /api/v1/account-deletion` | Explicit `confirmDeletion: true`, `source: app` or `web`. The verified identity supplies the account; a body account ID cannot select another account. |
| `POST /api/v1/account-deletion/access/request` | Website password/email/role verification using the existing limited-support ceremony and normal CAPTCHA/rate controls. Sends a real email code only when invoked. |
| `POST /api/v1/account-deletion/access/confirm` | Email-code confirmation plus a fresh CAPTCHA token. Returns the existing short-lived, revocable limited-support credential; no marketplace role or restriction is changed. |
| `GET /api/v1/admin/workspace/account-deletions` | Existing Supabase staff authentication, current `support.read` capability, audited access and cursor pagination. |
| `POST /api/v1/admin/workspace/account-deletions/:userId/review` | Current `support.write`, staff MFA, expected revision, internal reason and public update. Transactional request update and signed audit event. |

The durable `AccountDeletionRequest` model uses the account's `_id` as its own
`_id`, so Mongo's mandatory index enforces one request per account. There is no
TTL or additional index migration. Repeated submissions preserve the original
reference and review status. Only `requested`, `in_review` and `on_hold` exist;
`deletionCompleted` is always false. A separate reviewed execution receipt is
required before a completion status can be introduced.

Existing support-chat deletion tickets remain preserved. An explicit first
submission to the dedicated endpoint links the earliest matching legacy ticket
and retains its original request date. No bulk migration was run. A GET with no
dedicated record returns null; it does not claim that historical support tickets
never existed. Staff must reconcile the old support queue during rollout.

Old API responses, missing receipts and failed reads must not look like an empty
request list or successful deletion. Mobile version headers are not required on
these browser paths, but their authentication and maintenance checks remain.

## Configuration and genuine acceptance still required

1. Review the backend candidate separately; neither `main` nor `qa` is deployment
   authority. No combined-head deployment, database migration or hosted CI was
   invoked for this feature.
2. Configure website `NEXT_PUBLIC_API_BASE_URL` for the selected API origin and
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY` for the public Cloudflare widget. The widget
   must allow the actual website hostname. Configure the matching **server-only**
   `TURNSTILE_SECRET_KEY` and existing backend `TURNSTILE_SITE_KEY`; never put a
   secret in a `NEXT_PUBLIC_` variable. No secret values are stored in this note.
3. Retain the existing email-code delivery configuration, allowed website CORS
   origin and account throttle. The browser keeps credentials only in memory and
   uses a fresh challenge for each verification operation; it does not restore a
   saved token. No live challenge or email delivery was exercised here.
4. Staff must have genuine Supabase membership, server-managed `workspace.read`
   and `support.read`/`support.write` permissions, plus MFA for changes. The
   existing `ADMIN_AUDIT_SIGNING_KEY` (at least 32 characters) and its key ID must
   be configured. Review updates require Mongo transactions and the existing
   append-only audit collection; confirm the selected runtime topology supports
   them. No membership, permission, key or database state was fabricated.
5. Approve a responsible deletion operator and a public completion timeframe.
   Approve what to erase or retain, and for how long, across payments, active
   chores, disputes, Guardian/Business links, safety records, messages, media and
   provider records. Replace any incomplete privacy disclosures before launch.
   Retention must not become an indefinite unresolved request or mandatory
   support chat. Account erasure and completion notifications remain unimplemented.
6. After explicitly approved deployment/configuration, verify real own-account
   request, reload, duplicate submission, staff review/hold and returned public
   message across app and website. Include all five roles, restricted/onboarding
   access, revoked/expired sessions, unauthorized staff and actual delivery
   failures. Complete separate native/store and associated-data erasure acceptance.

The owner subsequently approved two-year inactivity deletion, a warning at least
30 days beforehand and a final completion email after actual erasure. This is a
separate automated lifecycle and remains unfinished. Ordinary app/web deletion
must be self-service; this staff queue is optional visibility and exception
handling, not routine approval. The backend follow-up retires the conflicting
30-day onboarding cleanup in source; an existing `expire_unverified_accounts`
runtime TTL index still requires a separately approved exact operator removal.

## Rollback boundary

Before an approved rollout, record the selected API image, website deployment,
client version, database permissions and audit key ID. Install and accept the
compatible API before distributing its clients. Do not issue erasure jobs from
this request-only queue. If an API rollback removes the new contract, clients
show an unconfirmed/unavailable state. Retain the request collection, original
references, revision history, legacy tickets and audit records; do not drop data
or undo review updates by restoring an older database. Reconcile requests before
resuming processing.

## Local verification

- Website: `npm run test:deletion`, `node --test scripts/test-admin-api.mjs`,
  `npm run typecheck`, `npm run lint`, `npm run build`.
- Companion API: `npm run test:deletion-contract`; focused middleware and legacy
  support/deletion regression tests. No genuine auth/provider outcome is implied.
- Flutter: request/controller/widget and service contract tests, shared widget
  architecture checks, full analysis and light/dark renders.

No deployed API, authenticated staff action, real email delivery, CAPTCHA
completion, production erasure, provider/media action or store approval is
proved by these local checks.

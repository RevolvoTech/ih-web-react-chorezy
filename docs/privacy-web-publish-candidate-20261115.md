# Public deletion and claims website candidate

Prepared November 15, 2026. No website push, hosted build, publish, Turnstile
change, real verification email, login, claim/payment or deletion submission was
performed. The owner's existing VPS deployment permission covers the backend;
website publication is a separate reviewable action.

## Actual public blocker

Opening `https://chorezy.com/account-deletion/` in a fresh browser from this
machine returned HTTP 200 with the title **Chorezy is not available in your
country yet**. Its visible body contained the country-unavailable page, not a
deletion form. HTTP 200 alone is therefore not availability proof.

GitHub's last recorded Production deployment is
`a1aee88b8dcd76d43b50a0ec28f2662f988b9146` (October 14); this is a historical
deployment reference, not independent proof of the exact current Vercel runtime
SHA. The local website has three unpublished commits after that reference:
`dfd0ea2` (request/staff queue), `b75aa6e` (policy documentation), and `f1db18b`
(receipt/closed-account claims). Publishing the reviewed descendant includes
those changes; do not treat this as only an analytics toggle or deploy a blind
combined head.

## Source repair and verification

The existing candidate already bypassed the marketing country gate for privacy
routes, but its analytics exclusion omitted claims and claim-return pages. A
local production build of `f1db18b` injected
`/_vercel/insights/script.js` on `/account-claims/`; the local script returned404,
and no real identity, financial information or telemetry was supplied.

The repair shares `isPrivateRoute` between the proxy and analytics component.
Deletion, claims and claim-return, privacy and staff paths do not initialize
marketing analytics on a direct load. The `beforeSend` filter checks each event's
own URL, so an SDK already loaded on a marketing page still drops private events
after client navigation. Marketing pages and similar-looking unrelated route
names retain their previous behavior. There is no CAPTCHA bypass or account
authority change.

Verification completed:

- Fifteen deletion/claim/privacy contract checks pass, including four new route
  and analytics checks. TypeScript, ESLint, production build and SEO artifact
  validation pass. The isolated build output is excluded from source lint/Git;
  the original generated route-type files were restored after the preview build.
- All14 existing admin contract assertions also pass. Their data-URL test loader
  initially could not resolve the balance-parser import introduced by the queued
  candidate. The loader now compiles that actual dependency; no fixture, token,
  role, permission or assertion was changed. Its original failed log is retained.
- Actual production-preview browser loads show the correct deletion, claim and
  return pages. Direct claim/return loads have no insights script. The callback
  installed by the real SDK on the home page drops private event DTOs while
  keeping the ordinary public control, including after footer navigation.
- At320px/390px, deletion has no horizontal overflow. Fields have visible labels;
  relevant input/button heights exceed44px. Keyboard focus reaches the email
  field with a visible3px outline. Desktop/mobile screenshots were inspected.
  The project deliberately uses a fixed light theme; no dark design was added.
- Four privacy-route GETs return200, `private, no-store`, and `noindex, nofollow`.
  Actual backend CORS preflights for the request/confirm endpoints permit
  `https://chorezy.com`. These are negative/configuration checks, not genuine
  account or delivery acceptance.

Raw browser snapshots, screenshots and receipts are under
`D:/ChorezyQaScratch/public-deletion-web-20261115/`, including the live blocked
page, local pre-repair analytics baseline, final screenshots, installed-callback
results, `candidate-http-receipt.json` and `cors-preflight.json`.

## Exact configuration and candidate dependencies

1. Select this reviewed website source with its preceding request/claim/staff
   changes. Keep existing waitlist/server-only Supabase configuration and staff
   identity requirements; public anonymous config is not staff membership or
   permission. No service-role credential belongs in `NEXT_PUBLIC_*`.
2. Build with `NEXT_PUBLIC_API_BASE_URL=https://api.chorezy.com`. The isolated
   preview intentionally used a closed loopback API port and no inherited
   credentials, so it could not submit a real account/provider operation.
3. Select the existing genuine Turnstile widget for `chorezy.com` (and
   `www.chorezy.com` if used). Its public site key must be set as
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY` at website build time, with the matching
   server secret kept private. The local project has no public site key; actual
   Vercel Production configuration was not read and remains unverified.
4. A selected running API container inspection showed the server secret present
   and `TURNSTILE_SITE_KEY` absent. The backend widget-configuration consumer uses
   that public setting. Configure the matching public key through the normal
   reviewed environment procedure; do not replace the secret, use test/bypass
   tokens or declare CAPTCHA readiness from a saved key. Actual hostname/widget
   configuration and a genuine verification remain unexecuted.
5. Keep the current default-OFF erasure/inactivity/mail/claims/payment/media gates.
   Website code exposes request/status and closed-claim UI; publishing it does
   not enable those workers or prove the associated payment/erasure workflows.
   The running backend is `16148b9`/image`89e9f355`. Later safety repairs on
   backend`qa` `1aa940a` remain queued for their coherent API/Worker batch.

The preview deliberately showed the truthful unavailable-verification message
and disabled button without a public key. This is configuration admission, not a
human CAPTCHA challenge or a rotator blocker. No human solve was attempted.

## Proposed owner-authorized publication and verification

After approval of the exact reviewed website SHA and widget configuration:

1. Record the actual current Vercel deployment/configuration and rollback target.
   Set only the selected public build settings; preserve existing server-only
   waitlist/staff settings. Keep private credentials out of logs/source.
2. Push the normal fast-forward website main and use its existing Vercel pipeline
   once. `[skip ci]` is not a guarantee that Vercel will ignore or run the push;
   observe the actual deployment. Do not start duplicate hosted builds.
3. Verify the exact resulting deployment and public page contents from the
   previously blocked location, plus privacy/no-store headers, footer discovery,
   analytics exclusion and visible genuine Turnstile admission. No account
   deletion/payment is part of this page-availability check.
4. Genuine request/confirmation acceptance then needs a selected disposable
   account, normal identity/role/email ceremony and an actual human challenge if
   presented. Record the precise human step; never bypass it or submit a primary
   account. All five roles/linked journeys remain in scope.
5. If publication fails, promote the specifically recorded prior website
   deployment through the supported Vercel control. Preserve original request,
   claim and financial/provider histories. Do not change API/Worker/DB state or
   replay requests to make the website rollback look successful. The prior
   website remains a privacy-route availability limitation; rollback is not a
   deletion/store gate PASS.

Google Play requires a working external deletion resource; see
[its account-deletion guidance](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).
This candidate prepares that path. It is not store approval, genuine erasure,
provider/native acceptance or nationwide compliance clearance. Canonical172 and
all eight NOT_CLEARED release gates remain unchanged; zero row promotions.

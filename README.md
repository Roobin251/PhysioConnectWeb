# PhysioConnect Web · Salem pilot

This is the proposed web client for [Roobin251/PhysioConnectWeb](https://github.com/Roobin251/PhysioConnectWeb). It serves responsive browser screens and a same-origin Cloudflare Worker gateway. The Android client and the existing Cloudflare Worker remain independent. The package has no runtime npm dependencies and contains no API keys.

## Before publishing

Use a private repository. Review the source and initial pilot rules before inviting anyone. Cloudflare's GitHub authorization only lets Cloudflare build what has already been pushed. The repository needs its first commit before deployment. Keep any real patient records, proof files, owner keys and Firebase credentials out of Git.

**Repository root** should contain `wrangler.jsonc`, `package.json`, `package-lock.json`, `public/`, `src/`, `tests/`, `.gitignore` and this README. Do not upload a ZIP as the application. Keep the existing default branch if the repository has one. The optional PowerShell helper included outside the app folder only publishes a first version into an empty or README-only repository. It does not force-push, change visibility or provision Cloudflare.

## Cloudflare setup

Use the account that owns the existing `physioconnect-next` Worker. In Workers & Pages choose the GitHub repository above. **Create a separate web Worker called `physioconnect`**. Do not rename or replace the mobile API Worker.

| Setting | Value |
| --- | --- |
| Project / Worker name | `physioconnect` |
| Root directory | Repository root |
| Build command | `npm run build` |
| Deploy command | `npx wrangler@4 deploy` |
| Node version | 22 or newer |
| Production branch | The repository default branch, normally `main` |
| Service binding | `CARE` to `physioconnect-next` in wrangler.jsonc |
| Files | The `public` folder is served as static assets. There is no dist folder. |

The [Cloudflare service binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/) forwards allowed web requests to the existing Android service. It requires both Workers in the same account. This project neither binds the production database directly nor installs a second reminder schedule. The review link opens the current owner portal on its own domain. Keep production branch access restricted. Do not connect an untrusted preview branch to the live service. Use a staging Worker and change the CARE binding before testing against test data.

For invitation-only **web signup**, add WEB_INVITE as an encrypted Worker secret. Without it the same registration rules apply as Android. That flag does not restrict existing accounts or signup from the Android client. The built-in city selection limits web discovery to the Salem pilot. It does not enforce a platform-wide geographic restriction.

## Local checks

Run `npm run build` with Node 22+ to check module syntax and run the tests. Tests use an isolated fake service binding. They never contact a patient or change the live database. Use `npm run dev` with Wrangler 4 and a locally running service named `physioconnect-next` for the full local experience. Serving the HTML alone cannot start an authenticated session. A live deployment uses HTTPS.

## What to test before inviting the practitioner

1. Check `/health` on the new web origin. Verify the existing Android health endpoint separately. The web health route is a process check, not a database check.
2. Open a private window. Verify Salem, zoom and drag, select Chennai and return to Salem. Deny geolocation. The directory should still work after login. Search results come only from active, verified profiles. No sample providers are seeded.
3. With authorized test accounts, check registration, recovery, role selection, a private practitioner submission, an approval in the existing portal, a service, a time window and an exception. Use a staging environment for simulated proof files.
4. Request a slot from the web. Check the same request on Android, confirm it there, return to the web and verify messages, reminders, expiry and cancellation. Test two attempts at the same time. Only one should be accepted.
5. Confirm a session ends on sign-out, verify suspended-account behavior and test narrow screens and keyboard navigation. Report cross-device status mismatches before wider testing.
6. Check the limits on [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/) and the [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/). The app renders only visible raster tiles and links to the required attribution. Review expected traffic and choose a suitable tile provider before wider release.

## Scope and limitations

- The UI is built with native ES modules, HTML, CSS and custom SVG artwork. No external JavaScript is embedded. OpenStreetMap raster tiles are fetched directly in the browser. Exact search locations stay in memory. City and language are remembered.
- Web sessions use seven-day Secure, HttpOnly, SameSite cookies. Sensitive requests require same-origin JSON POSTs and the web header. Authenticated responses are marked no-store. The backend remains authoritative for access control, conflicts and pricing.
- The pilot keeps the current login requirement for live listings. Chennai is a preview. English is the primary interface. Selected patient controls have Tamil labels. A native speaker should review and complete the translation.
- The current shared API releases the original appointment when a replacement is requested. The UI warns the patient and asks for confirmation. A change to retain the original time would require a coordinated backend update.
- The web inbox works with the current service. Browser notifications here are opt-in and limited to an open session. Android Firebase remains separate. Background web push and a full offline PWA are future work.
- Public listings, paid features, electronic clinical records and video consultations are outside this build. Review policy, consent, support and account-deletion handling before accepting real medical information. The current service supports automatic removal of unused accounts only. Other deletion requests are routed to the owner for review.
- Keep the review key private. Only the existing owner portal handles reviewer access. No credentials, Cloudflare account ID or database identifier belong in the repository.

## Deployment notes

Keep the previous Worker deployment available for rollback. Reverting a frontend release does not reverse appointments already created. No hosting charge or paid service is required by this source package. Free-tier operation depends on actual usage.

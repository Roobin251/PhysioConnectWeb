# PhysioConnect React migration

## Scope and baseline

The original web project used ES modules with string rendering. All 17 original checks passed before migration. Reproducing the patient flow on the archived build showed that an unsubmitted keyword and visit type disappeared after applying a fee filter. The old booking service cancelled an original visit at replacement submission. The existing profile flow already uses email OTP and patient setup. The old saved recovery code stays retired.

The migration uses React Strict Mode, TypeScript strict checks, Vite, Tailwind, React Router, Lucide and self-hosted Inter and Noto Sans Tamil. The landing artwork is an original SVG. No patient information is placed in the URL. Search and location stay in React memory, while city and language preferences can persist locally. Sign-out clears private state. Map tiles are requested from OpenStreetMap when a map is open. They reveal the viewed area to the tile provider.

## Routes and files

Old hashes like `#visits` resolve along with `#/visits`. Reviewer access stays separate from patient navigation.

| Link | Implementation | Behavior |
| --- | --- | --- |
| `#explore` | src/features/Explore.tsx, Booking.tsx | Saved criteria, city preview, list, map, detail, service, time and review |
| `#visits`, `#visits/pending`, `#visits/today`, `#visits/completed`, `#visits/outcomes`, `#visits/upcoming`, `#visits/history` | src/features/Visits.tsx | Counts and lists share the effective status and IST deadline calculation |
| `#today` | Today, Visibility in Visits.tsx | Urgent queue, next visit, schedule and clinic visibility |
| `#messages`, `#messages/<id>`, `#bell` | src/features/Messages.tsx | Inbox, conversation, receipts, alerts and open-tab reminder opt-in |
| `#setup`, `#profile`, `#profile/clinic` | src/features/Account.tsx, Practice.tsx | Sign-in, OTP reset, role, patient details, practice proof, pin, services and account tools |
| `#hours` | src/features/Hours.tsx | Split shifts, date overrides, leave, copied hours, booking impacts and estimated slot preview |
| `/api/care`, `/health`, `/admin` | src/worker.js | Existing origin checks, HttpOnly cookie, CARE binding and staff redirect retained |

Other changed files

- `index.html`, `src/main.tsx`, `src/app/context.ts`, `src/components/{ui,Map}.tsx`, `src/theme.css` and `public/movement.svg` provide the shell, tokens, artwork, reusable controls and map lifecycle.
- `src/lib/{api.ts,model.ts,rules.ts,core.js,core.d.ts,map.js,map.d.ts,map.css}` contain typed contracts, abortable reads, filtering, time, geometry, price and map helpers. The original core rules have moved inside the build. Public legacy templates, scripts, styles, entry HTML and the superseded scene have been retired. The existing logo and security headers remain.
- `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `playwright.config.ts` and `wrangler.jsonc` configure dependencies, tests and asset output.
- `tests/web.test.js` retains the Node assertions with the core import moved. New checks are in `tests/components.test.tsx`, `tests/flows.spec.ts`, `tests/otp.spec.mjs` and `tests/local/{booking,care,server,start,before}.mjs`. Screenshots under `evidence/` use fictional people. The original and new captures use the same synthetic practices at different moments in the booking scenario.
- In the separate private Worker directory, `domain/{booking,profiles,service}.js` and `worker/portal.html` add local service support. The local before and after copies are saved beside this project in `../PhysioConnect-React-Support`. The Android source is unchanged.

## Service behavior and rollout

- The gateway still accepts only the existing allowlisted actions. The browser posts same-origin JSON to `/api/care` with `X-Physio-Web: 1`. Only server code handles the session token. Profile search stays behind login. Chennai is a preview. Salem has a 30 km pilot radius in addition to the practitioner travel radius. The 30 km Salem restriction is a web discovery rule, not a server-wide Android policy.
- The local service advertises `settings.protectedReschedule`, `languageList` and `profileExtras`. New capabilities travel in existing replies. Existing live deployments without these fields get a warning and explicit consent for any immediate-release replacement. Without confirmed directory status the interface does not assert that a practice is listed.
- A change to a future confirmed visit sends `request` with `replaces`, `protectOriginal: true` and its stable `requestId`. The local service holds both sets of slots, caps the pending expiry at the earlier start, and checks the original, schedule, credentials and reservation again on confirmation. One guarded transaction updates both visits and their locks. Decline, expiry and withdrawal retain the first visit. Cancelling the original also closes the replacement. Older clients missing this flag receive an update-required response for a change on this local service. They can still create normal bookings.
- New practice fields include `languages`, private `institution`, `authority` and `jurisdiction`. Staff can see the last 20 new local review decisions. Older decisions are not reconstructed. A change to a credential triggers review. Proof remains limited to 650,000 bytes. Local image resizing still requires checking the result. The original separate reviewer portal remains protected. Local review decisions were not made on production.
- Private patient preferences `contact` and `accessNeeds` can be saved. A submitted booking may carry `sharePhone: true` or `includeAccess: true` only by deliberate selection. Home address and coordinates go to the practice at submission. Clinic and online payloads omit those location fields. A practice should enter only a public service location because older clients can display the stored address.
- Before a production rollout, integrate the additive fields with the Android client. Have Android read the capability flag, show the corresponding replacement warning, send the flag for protected changes, and identify pending linked requests for practitioners. Test both Android versions before making protected replacement mandatory. Test guarded writes, jobs and duplicate requests against a disposable Supabase staging schema and test mail account. Keep the staff portal private. Release only after explicit approval.
- Remaining dependencies include a consented non-residential service-area representation for home-only practitioners, declared clinic access, auditable guardian/dependent booking relationships, and server enforcement for travel buffers or a separate travel surcharge. Proposed extensions are `publicArea` with coarse coordinates, `accessFeatures[]`, an authorized `recipientId` on requests and `travelMinutes` and `travelFeePaise` in both availability and the accepted quote. Until then, the practice enters one total fee and leaves manual schedule gaps. Online calls are arranged externally through chat. No in-app video, family booking or payment processor is implied.

## Rollback

No production release was made. Switch the web checkout back to the clean baseline branch after saving local work, rebuild and restart the local server. Restore the four corresponding original private source files from `../PhysioConnect-React-Support/before/` and rebuild the private Worker only if reverting local backend changes. A future production rollback should first pause new replacement submissions, reconcile pending linked records, keep compatible service support until they resolve and only then roll back clients and Workers. Do not restore a stale database over later appointments.

# Local verification | 17 December 2026

The web, service and Android 2.5 suites passed 93 tests. This total counts each test once and excludes manual checks and baseline runs. The service and Android suites use the separate private projects.

| Suite | Passed | Evidence |
| --- | ---: | --- |
| Existing web gateway and rules | 17 | Origin and cookie controls, OTP, geography, time, home privacy, scheduling |
| React Testing Library and Vitest | 17 | Search retention, service precedence, ₹9,999 versus ₹10,000, expired requests, counts, split shifts and map URLs |
| Shared Worker tests | 15 | Isolated authentication, mail, review, bookings and related service behavior |
| Local service integration | 8 | Locks, cancellation, duplicate acceptance, decline, expiry, optional sharing and home pin visibility |
| Chrome via Playwright | 11 | Both roles, onboarding, email challenge, languages, maps, appointment change, schedule, chat and Android download |
| Supabase adapter | 14 | Server adapter behavior using test data |
| Android unit tests | 11 | Client rules, pin and directions URLs and home visit restrictions |

## What ran

The original build ran before editing. The browser comparison used the original public folder copied to the ignored local baseline directory. The first command below ran in a separate shell alongside the screenshot script.

```powershell
$env:PORT='8790'
node tests/local/server.mjs --before
```

```powershell
node tests/local/before.mjs
```

The following commands summarize the final verification runs in their respective working directories. The lockfile was generated with the dependency versions in package.json. Development and preview used the same port at different times.

```powershell
# PhysioConnectWorker
npm.cmd run build
npm.cmd test
npm.cmd --prefix supabase test

# PhysioConnectNext
.\gradlew.bat :app:testDebugUnitTest :app:assembleRelease

# PhysioConnectWeb
npm.cmd ci --no-fund --no-audit --prefer-offline
npm.cmd run dev
node_modules/.bin/prettier.cmd --write "src/**/*.{ts,tsx,css}" "tests/*.{ts,tsx,mjs}" "tests/local/*.mjs" "vite.config.ts" "playwright.config.ts" "tsconfig.json" "index.html"
npm.cmd run build
npm.cmd run typecheck
npm.cmd run integration
npm.cmd run test:browser
git diff --check
npm.cmd run preview
```

The local build uses Vite's native config loader. The production bundle includes two local fonts, SVG artwork, the download page QR code, headers and lazy feature chunks. The web gateway implementation is unchanged.

## Test coverage and limits

- The compiled app used a loopback Miniflare gateway, not a live Cloudflare deployment. A separate copy of the real application service executed on an in-memory SQLite adapter. The OTP test substitutes an in-memory mailbox and calls the real gateway and authentication code. No email was delivered externally.
- Chrome ran the patient and practitioner journey at 360 and 390 CSS pixels in English and Tamil. GPS denial, blocked external tiles and a 170 ms request delay were simulated. The patient chose Fairlands manually, compared two home options up to ₹500 and requested a ₹450 visit. The practitioner confirmed it and the patient saw the matching time after reload. Fixture screenshots are linked in the README.
- The landing page was checked at 320, 360, 390, 640, 768, 1024 and 1440 px. A separate signed-in check used 200% CSS zoom. The signed-out page passed the selected automated axe checks. This is not a full WCAG certification. A native Tamil speaker should review the copy, especially specialist terms and errors. User-entered names and service descriptions remain in the language entered.
- Changes to the original login-screen skip focus, sign-out routing, filter persistence and mobile practitioner link were verified locally. A midnight test initially advanced its query to a different day. It now checks the original service date across expiry.
- Android 2.5 installed over 2.4 and launched on an API 35 emulator. The local tests did not exercise physical GPS, handoff to a physical phone, live Supabase records, external mail, push delivery or production reviewer actions. Review staff decisions and private document resizing with staging credentials. See [the migration notes](MIGRATION.md).

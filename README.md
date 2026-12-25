# PhysioConnect Web

[Open PhysioConnect](https://physioconnect.cloud/) · [Download Android](https://physioconnect.cloud/#/android) · [Android 2.7 release](https://github.com/Roobin251/PhysioConnectWeb/releases/tag/android-v2.7)

Select a Tamil Nadu district, use GPS or place a pin to find verified physiotherapists within 30 km. A district choice starts at its headquarters. Move the pin to search another part of the district. The distance filter crosses district lines. Patients can view clinic pins and directions in Google Maps. Practitioners can set their clinic pin on OpenStreetMap and get directions to a confirmed home visit. The app and website share one account.

District names follow the [Tamil Nadu district list](https://lokbhavan.tn.gov.in/districts-of-tamil-nadu/). The web and Android clients use the same [simplified boundaries and headquarters](https://github.com/datta07/INDIAN-SHAPEFILES) for local labels. See the [data license](public/tn-districts-license.txt). Boundaries are approximate. Only a named district selection is saved to local preferences. GPS and custom pins keep their original coordinates for the current search.

Use the Android page to get the signed APK for Android 7.0 or later, read the installation steps or check its SHA-256. The desktop page has a QR code for opening the same page on your phone. This repository contains the React website and gateway. The Android installer is attached to the release.

## Try the local build

Use **[the compiled preview](http://127.0.0.1:8788/)** on the development PC. If stopped, run `Open-PhysioConnect-React.cmd` in the parent folder or run `npm run preview` here after building. The server binds only to loopback. Its database resets on restart. Use fictional details only. The preview uses the shared application service with an in-memory SQLite adapter. No database credentials, production documents, reviewer credentials or live mail are needed.

| Role | Synthetic email | Demo password |
| --- | --- | --- |
| Patient | patient@example.invalid | ExampleOnly123 |
| Practitioner | practice@example.invalid | ExampleOnly123 |
| Practitioner 52 km north of Salem | outside@example.invalid | ExampleOnly123 |

Try both roles in separate browser profiles or use a private window for the second person. Choose Salem from the district selector, type **knee**, choose **Home visit** and set the maximum to **₹500**. Open Anitha R., choose an available time and submit a fictional address with a confirmed pin. Review the request from **Today** in the practitioner window. Return to **My visits** as the patient. The normal preview seeds accounts without OTP delivery. The browser test for OTP uses an isolated delivery callback.

## Screenshots

| View | Original | React | Phone |
| --- | --- | --- | --- |
| Patient | [Before](evidence/before-patient.png) | [After](evidence/after-patient.png) | [English](evidence/after-patient-mobile.png) · [Tamil](evidence/after-patient-ta-mobile.png) |
| Practitioner | [Before](evidence/before-practice.png) | [After](evidence/after-practice.png) | [English](evidence/after-practice-mobile.png) · [Tamil](evidence/after-practice-ta-mobile.png) |

[Test report and commands](VERIFICATION.md) · [Signed-out homepage](evidence/after-explore.png) · [Implementation, verification, service contracts and rollback](MIGRATION.md)

## Setup

Use Node 24.12 or another compatible recent Node with native TypeScript stripping and node:sqlite. The test machine has npm 11.6 and Chrome. The independent web build uses the locked packages here. The interactive preview, development and integration tests also use the adjacent private `../PhysioConnectWorker` source, its installed dependencies, migrations and compiled `dist/server/index.js`. Keeping that service outside this repository keeps its server files out of browser assets. From the web folder in PowerShell, the local workflow is

```powershell
Set-Location ../PhysioConnectWorker
npm.cmd run build
npm.cmd test
Set-Location ../PhysioConnectWeb
npm.cmd ci --no-fund --no-audit --prefer-offline
npm.cmd run build
npm.cmd run integration
npm.cmd run test:browser
npm.cmd run preview
```

Use `npm run dev` instead of the preview for live editing. Vite serves port 5173 and proxies the original request origin to the local Worker on port 8788. Do not start both commands on the same port. Playwright starts a separate temporary Worker on port 8793. The production web build runs strict type checking, the original Node tests, Vitest and Vite. Only `dist` is the Worker asset directory.

## Deployment boundary

The `wrangler.jsonc` service binding points to the live CARE Worker. Use the included local scripts for development. A production branch push or Wrangler deploy can affect real patients. See [MIGRATION.md](MIGRATION.md) for compatibility and rollback. For each Android update, verify the uploaded APK against the signed file and update `src/lib/androidRelease.ts` and the browser test. The QR code points to the stable download page.

## Public search and SEO

The application retains its existing hash-based signed-in routes, while public, crawlable information pages live under `public/` and are included in the Vite build. The Tamil Nadu directory provides links to the district and language selection in the existing app. The Tamil page is the alternate of the English directory. The public pages contain no live practitioner, patient or appointment data.

- `/physiotherapy/tamil-nadu/` and `/ta/physiotherapy/tamil-nadu/`: district directories
- `/physiotherapy/services/`: public service categories with direct links to supported app filters
- `/physiotherapy/home-visits/`: home visit guide
- `/for-practitioners/`: practitioner onboarding guide
- `/android/`: Android information and official download link (legacy `/#/android` and QR remain unchanged)

When adding or removing public content, keep `public/sitemap.xml`, the visible navigation, canonical links and `tests/seo.test.js` in sync. Do not include patient, appointment, profile, chat or administrative data in public pages. After an approved deployment, verify the public domain in Google Search Console and submit the sitemap. No ranking is guaranteed.

To verify the compiled website independently of the private service, run `npm run build`, install the Playwright Chromium browser (`npx playwright install chromium`), then run `node tests/seo-smoke.mjs`. It serves the built assets through a local Cloudflare runtime and exercises public pages and signed-out entry links only.

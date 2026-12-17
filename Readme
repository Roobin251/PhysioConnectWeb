# PhysioConnect Web

**Salem, Tamil Nadu · Soft launch proposal · 17 December 2026 · Draft 0.1**

![Download the original README.md or copy Markdown](visualize\:fde1_bGliZmlsZV9ST3h0LThnMzJfdW1FUmdiYWV3Y3pn_FileDrive_8316442009948191bbd338de3d1d1a57)

A person in Salem should be able to open one link, find a verified physiotherapist, see the fee and next available time, and request a visit from their browser. The practitioner should be able to respond between appointments. A patient who later opens the Android app should see the same request, conversation and decision.

**For review only.** This README describes a future web app. It authorizes no build, deployment, change to Android or invitation to a practitioner. The baseline comes from the existing product brief and the last documented Android 2.1 and Cloudflare implementation. Proposed features below still need validation against the current source.

## 1. Decisions to review first

Edit the proposed choice column or add notes before development. The rest of this document uses these defaults.

| Topic | Proposed choice | What to confirm |
| - | - | - |
| First market | **Salem** is the only launch market. Chennai is a selectable map preview. | Keep Chennai visible at launch or hide it until onboarding starts there? |
| First practice | Invite one willing local practitioner to help test the workflow in private. | Which services, prices, opening hours and coverage can be published? |
| Public access | Visitors can browse consenting, verified profiles. Sign-in is needed to request a time, chat or manage records. | Should browsing also be restricted during the pilot? |
| Pilot access | Start with invited testers. Use an invite check for new pilot bookings until the owner opens access. | Who should receive the pilot link and who provides support? |
| Languages | Start with English and Tamil for the core patient journey. Have a Tamil speaker review the wording. | Is bilingual support required on day one for the practitioner and admin screens too? |
| Booking | Practitioner approval is required. Start with a configurable two-hour response window, capped at the visit start. | Should requests be accepted outside working hours? |
| Payments | Show fees in rupees. The practice handles collection directly during the pilot. | Confirm cancellation, late arrival, travel fee and payment wording. |
| Android | Share accounts and records. This proposal changes the web map default only. | Should the next Android update also switch from Bengaluru to Salem? |

### What counts as a successful first visit

A visitor opens the link on a phone and sees **Salem, Tamil Nadu** without a location prompt. They can tell whether a practice is verified, what a visit costs, how long it takes and when they can go. After sending a request, they can clearly distinguish **Waiting for confirmation** from **Confirmed**. The practitioner can act on the request and see the updated schedule in one place.

## 2. What to keep and what to add

| Area | Existing foundation to preserve | Proposed web work |
| - | - | - |
| Identity | Email, password, saved recovery code and one patient or practitioner role | Responsive sign-in, return to the selected time after login, web session controls |
| Discovery | OpenStreetMap, a 30 km search radius, verified profiles, service and availability filters | Salem opening view, linked map and list, city picker, optional public discovery |
| Care coordination | Requests, decisions, history, rescheduling, chat, alerts and reviews | A daily dashboard for each role, readable timelines and cross-device updates |
| Practice | Credential review, clinic details, mode-specific services, prices and schedules | Guided onboarding, calendar editing and a request queue beside the day’s schedule |
| Administration | Existing private review portal, reviewer keys, reports, account controls and settings | A clearer work queue, launch readiness checks and city-level activity |
| Infrastructure | Owner-controlled Cloudflare Worker and D1, Android Firebase notifications, scheduled maintenance | Web assets on Cloudflare, browser authentication and optional web push with its own setup |

The working assumption is a responsive website that can later be installed as a progressive web app. Every essential task should work from a normal browser tab. No desktop server, ChatGPT Sites account or Android installation should be needed.

## 3. The first screen in Salem

Use the working headline **Find a physiotherapist in Salem**. The first controls are a city selector, a specialty or clinic search, a consultation mode selector and **Use my location**. Put the nearest available options next to the map. Avoid a full-screen welcome animation that pushes the map below the fold.

**Desktop layout**

```text
PhysioConnect     Salem ▾     Explore    My visits    Messages    Sign in
Find a physiotherapist in Salem                   English / தமிழ்
[Search specialty or clinic]  [Mode ▾] [Date ▾] [More filters]

┌──────────────────────────────┬─────────────────────────────────────┐
│ Verified practices           │             Salem                   │
│ [Soonest] [Nearest] [Fee]    │        OpenStreetMap                │
│                              │     Select a marker or card         │
│ Selected practice            │                                     │
│ Mode · fee · duration        │         [Search this area]          │
│ Next available time          │                                     │
│ [View profile and times]     │ [Recenter]   © OpenStreetMap…       │
└──────────────────────────────┴─────────────────────────────────────┘
```

**On a phone**, keep the city and search visible at the top. The map sits above a sheet that can show one practice, half a list or the full list. A clearly labelled **Map / List** control offers the same experience without dragging. Keep attribution, zoom controls and the booking action clear of the sheet and phone navigation bar.

**When there is only one practice**, give that practice a useful card with its services, next opening and fee. Keep enough map context to understand the neighborhood. Do not stretch a single result into a carousel, invent recommendations, or show sample ratings.

## 4. OpenStreetMap and Tamil Nadu behavior

| Situation | Expected behavior |
| - | - |
| Fresh visit | Start near [Salem](https://www.geonames.org/1257629/salem.html) at approximately 11.6538° N, 78.1554° E with a proposed city zoom of 12. Center the first search here. |
| Returning visitor | Restore a city they explicitly selected on this browser. A **Back to Salem** control resets the city, map and results. Keep exact GPS coordinates in memory only. |
| Chennai selected | Move near [Chennai](https://www.geonames.org/1264527/chennai.html) at approximately 13.088° N, 80.278° E. Show **Chennai is coming soon** and a Salem shortcut while the city is closed. Never display Salem results under Chennai. |
| Location allowed | Ask only after **Use my location**. If the person is in the pilot area, center the search on that point and show what distances are measured from. |
| GPS unavailable, denied or outside coverage | Keep manual selection working. Explain the launch area and offer **Explore Salem**. Never silently fall back to Bengaluru. |
| Pan or zoom | Moving the map alone keeps the last results. **Search this area** uses the new center. Discard stale responses after a newer search. |
| Tiles or graphics unavailable | Preserve the selected center and filters. Show a list with locality, mode, fee and next opening, plus **Retry map**. Booking stays usable. |

### Search rules

- Use MapLibre GL JS with OpenStreetMap data. Keep the tile URL and provider attribution configurable. Use named latitude and longitude fields internally. Pass longitude first to MapLibre.

- Default to 30 km from the search point. Markers represent approved public practice locations. A 30 km discovery result does not guarantee a home visit. Check the practitioner’s own coverage before a home request.

- Offer specialty, clinic, home visit, online, price range, minimum rating, date and availability filters. Show removable filter chips and **Clear filters**. Rank by the selected sort with a stable tie-breaker. Show **No reviews yet** for an unrated practice.

- Selecting a result highlights its marker and selecting a marker reveals its card. Preserve the map position and filters when returning from a profile. If the visible map covers only part of the search radius, offer **Fit all results**.

- Start with a curated locality list validated by the Salem practitioner. Candidate labels include Fairlands, Hasthampatti and Suramangalam. Search the practice catalogue locally or through the app API. Never send appointment details, a private home address or a patient name to a map provider.

- Keep [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) visible. Select a tile service that permits the expected traffic before launch. Follow the [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) and avoid offline tile downloads. Do not use the [public Nominatim service](https://operations.osmfoundation.org/policies/nominatim/) for live autocomplete.

## 5. Make the dashboards feel alive

Give each role one clear question to answer on arrival. Change the page when a decision, message or appointment changes. Keep the screen quiet when there is no work to do.

### Patient · What happens next?

| Position | Content | How it changes |
| - | - | - |
| Top | A short greeting, city switcher, language, messages and notification bell | Show an unread count only for unread items. Preserve the selected city across tabs. |
| Main card | The most urgent open visit, with date, time, practitioner, mode and total fee | A pending request shows the reply deadline. Confirmation reveals directions for clinic visits or the appropriate visit instructions. |
| Map and list | Nearby verified practices and their next bookable times | Picking a date refreshes available slots. The selected practitioner stays highlighted. |
| Visit timeline | Requested → confirmed → completed, with separate branches for decline, cancellation and expiry | Every change shows a timestamp. An expired request offers **Find another time**. A completed visit offers **Leave a review**. |
| Recent activity | Unread conversations, important changes and a link to history | Each row opens the exact visit or thread. Never display private message text on a public page. |

With no bookings, discovery takes the main position. With a confirmed visit today, the visit card moves above discovery. After a cancellation, show who cancelled, whether a replacement exists and what the patient can do next.

### Practitioner · Who needs my attention today?

```text
Today       [Previous day] [Today] [Next day]       [Block time]
Pending requests     Confirmed today     Free time     Unread

Requests by reply deadline          Today's schedule
[Review a request]                  Visits, breaks and blocked time
[Confirm] [Decline] [Message]       Current time line and open slots

Next seven days                     Practice status
Daily bookings / available slots    Verification · services · hours
```

- **Before approval**, replace empty charts with onboarding progress. Show the next missing item, what the reviewer will see, the latest feedback and a resubmit action. Explain why the listing is hidden.

- **During the day**, put requests closest to expiry first. Opening one reveals the service, mode, price, requested time, conflicts and any linked reschedule. Require a deliberate decision. Remove an item from the queue only after the server accepts the action.

- **Calendar** supports day and week views, a mobile agenda, recurring working periods, breaks, leave, date overrides and closing a single slot. Warn about existing bookings before reducing hours. Never silently cancel them.

- **Weekly overview** shows confirmed visits and available capacity per day. Selecting a bar opens that date. If no hours are configured, offer **Set working hours**. If there are no bookings, offer **Preview my listing**.

- **At the end of a visit**, allow the practitioner to mark it complete once eligible. Show a separate list of past visits awaiting a decision. Keep clinical notes outside the product.

### Administrator · What needs a decision?

Start with applications awaiting review, returned applications, open reports and the oldest unresolved item. Clicking a count opens the matching queue. Below it, show a Salem pilot summary with active practices, requests, confirmations, completed visits and response times. Date filters must apply to the entire summary.

**Review flow.** Open a submitted profile and its private proof side by side. Check registration, qualifications, practice details and the current submission version. Approve or return it with a clear reason. A changed submission forces a fresh review. A verified badge means the platform completed its defined document check and must not imply a guaranteed clinical outcome.

**Owner controls.** The owner can suspend or reactivate accounts, resolve reports, adjust specialties and response times, and grant or revoke reviewer access. Delegated reviewers see only the application and proof needed for their work. Preserve the independent reviewer portal and keep owner credentials outside the web client and repository.

### Visual direction

Use the mobile app’s ink navy, mint and warm accent colors. Pair a pale background with clear white panels, generous spacing and strong typography. Let a single illustrated movement motif identify the product. Use the same consultation icons and status wording on mobile and web.

- Give pending, confirmed and cancelled states distinct labels and icons. Avoid communicating status through color alone.

- Animate a selected map marker, slide in a request detail panel and briefly highlight an updated slot. Keep transitions around 150–250 ms. Respect reduced-motion settings and avoid automatic map movement while someone reads.

- Show loading placeholders only while a request is running. Distinguish no results, no open slots, no network and server failure. For stale information, show the last refresh time and a retry control.

- Aim for [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Support keyboards, screen readers, visible focus, large touch targets, text resizing and Tamil font rendering. A user must be able to complete a booking without interacting with the map.

- No demo patients, fictional testimonials, fake activity counters or invented reviews. Any prototype data must remain clearly labelled and isolated from the pilot.

## 6. Navigation and access

| Audience | Proposed web routes | Primary tasks |
| - | - | - |
| Visitor | `/`, `/explore`, `/practitioners/{id}`, `/sign-in`, `/register`, `/recover` | Browse the approved directory, choose a time, create or recover an account |
| Patient | `/home`, `/visits`, `/visits/{id}`, `/messages`, `/alerts`, `/account` | Request care, track changes, coordinate, review and manage personal details |
| Practitioner | `/practice`, `/practice/requests`, `/practice/calendar`, `/practice/profile`, `/practice/services` | Set up a practice, upload credentials, manage services, availability and decisions |
| Reviewer and owner | `/admin` with permission-specific sections | Check submissions, process reports and manage access |
| Everyone | `/help`, `/privacy`, `/terms`, `/account-deletion` | Understand the service, ask for support and request data deletion |

Use a desktop sidebar for signed-in workspaces and a compact bottom navigation on phones. Patients get **Explore, Visits, Messages, Profile**. Practitioners get **Today, Calendar, Messages, Practice**. Keep the notification bell in the header. Browser Back should close an open detail panel before discarding a search.

**Account journey.** Support sign up, sign in, sign out, role selection and recovery with the saved recovery code. Display the code once and ask the user to store it privately. Explain the existing recovery method before they leave that screen. Do not promise an email reset until one is implemented. A user who signs in halfway through booking returns to the chosen service and date, with availability rechecked.

## 7. Profiles, services and appointment rules

### Practitioner setup

1. Enter professional name, biography, qualifications, registration details, experience, specialties and languages spoken. Upload credential proof privately. Keep the original document and registration identifiers out of public responses.

2. Add the clinic name, public address and map pin. Ask the practitioner to approve the public pin. The first pilot can use one clinic per practitioner. Additional locations require location-specific hours and conflict checks before enabling them.

3. Add a named service with description, duration, mode and fee. Independently enable clinic, home or online services. Home visits require coverage and clear travel terms. Only offer online appointments if the practitioner has an agreed way to provide them.

4. Set weekly hours, slot length, breaks and exceptions. Show a patient preview of the next available dates before publishing.

5. Submit for review. Confirmation of submission is separate from approval. Changes to identity or credentials require review again. Only active, verified practices with a suitable service and valid availability may receive new requests.

### Request a visit

1. Open a practitioner profile with a biography, verification status, qualifications, experience, specialties, available modes, fee, clinic location, coverage and eligible reviews.

2. Choose a service, mode, date and available time. Show fees in ₹ and times in Indian Standard Time for the pilot. Mark unavailable dates and offer the next open day.

3. Show the complete quote before submission. Collect a private home address only for a home visit, with a clear explanation of who can see it. Do not ask for clinical history.

4. The server rechecks the practice status, coverage, service, duration, price, time and conflicts. If terms changed, show the new terms and ask the patient to confirm them. Repeated clicks should create one request.

5. Show the decision deadline, the request status and a message action. Allow coordination only with the linked practitioner. Sending a message never confirms a time.

### State changes and edge cases

| Event | Behavior |
| - | - |
| Request submitted | Show **Waiting for confirmation**. Protect the time from overlapping requests while the hold is valid. |
| Practitioner confirms | Notify the patient, update both calendars and schedule a reminder. |
| Practitioner declines or request expires | Release the hold, record the outcome and offer another time. The server must reject a late confirmation even if background cleanup has not run. |
| Either party cancels | Confirm the action, record who cancelled, notify the other participant and release the eligible time. |
| Patient asks to move a visit | Link the old and new requests. The proposed rule would preserve the original confirmed booking until the replacement is accepted. Switch both records together. A decline or timeout must leave the original intact. Check Android compatibility before changing this rule. |
| Appointment completed | Preserve history and allow one patient review. Block reviews for unconfirmed or cancelled visits. |
| Two people choose one time | Only one succeeds. Show the other person updated slots without losing the service and date. |
| Connection fails while submitting | Show **Checking your request**. Reconcile with the server before retrying. Never display an unverified confirmation. |

### Messaging and alerts

Keep conversations tied to a booking relationship. Show unread counts, send status, read receipts and recent history. Offer a report action with a visible next step. Keep message text and visit details out of lock-screen previews by default.

Use the in-app inbox for requests, decisions, messages, reminders, review feedback and cancellations. Keep Android FCM working. Offer opt-in browser notifications separately on supported devices after explaining the benefit. If permission is declined or the browser is unsupported, all updates remain accessible in the inbox.

## 8. How the web app would work with Android

**Recommended architecture.** Build a responsive TypeScript and React frontend using MapLibre GL JS. Serve the browser assets and API from the owner’s Cloudflare account. Keep the existing Worker responsible for authorization, slots, booking decisions and notifications. Use the same D1 records for both platforms. This stack is a recommendation for review.

| Layer | Reuse or extend | Guardrail |
| - | - | - |
| Browser UI | Shared components for cards, dates, timelines, filters and accessible forms | Load the map only on discovery and location screens. Preserve list access when graphics fail. |
| Routing | Keep the existing `/v1`, `/admin`, `/admin/api` and `/health` routes working. Add web routes without intercepting API calls. | Check Android and older admin links before each release. |
| Identity | Reuse the existing accounts, role checks and recovery behavior. Add secure, expiring browser sessions. | Prefer same-origin secure HttpOnly cookies with CSRF protections. Retain Android’s existing session contract. Never embed an owner key in a web bundle. |
| Discovery | Reuse the distance, verification, filter and slot logic. Add an explicit public projection if guest browsing is approved. | Expose only opted-in public fields. Never broaden access to the authenticated patient or review endpoints. |
| Booking and chat | Use server-side conflict checks, stable request IDs, revisions and shared history. | The browser cannot grant itself a role, set a fee or bypass a booking decision. |
| Data | Keep accounts, profiles, schedules, bookings, threads, reviews, reports and alerts in D1. Plan any new city, consent or pilot access fields as compatible migrations. | Keep credential proofs private. Assess private object storage if document sizes or volume grow. |
| Updates | Refresh on page focus and after actions. Use bounded polling for open views, then evaluate live connections against demand. | Pause background polling when hidden. Back off on failure. Show when the screen last synchronized. |
| Notifications | Retain the existing scheduled maintenance and Android sender. Add web registration per browser, a service worker and web push keys if enabled. | Register only with consent and remove device associations at logout. Test on supported browsers using [Firebase’s web setup](https://firebase.google.com/docs/cloud-messaging/js/client). |

### Integration checks before writing the first feature

- Compare the current Android client and Worker contracts with the draft. Verify service modes, time zones, pending holds, replacement bookings, cancellation rules, credential access and role permissions. Record deviations for approval.

- Make a separate staging environment with its own database, file storage and test notification targets. Keep real user details and production credentials out of it. Test an upgrade and rollback before touching the live service.

- Confirm whether the launch restriction applies to both Android and web. Hiding a city in the browser alone will not prevent new requests through another client. Enforce any agreed restriction on the server without hiding existing visits.

- Verify pilot traffic fits the owner’s [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) allowances. Track request volume, database work, map traffic and failures. No purchase, billing change, domain registration or deployment is part of this review.

### Performance and reliability targets

Use these proposed targets when testing the first prototype.

- Test at 360 px, 768 px and 1440 px widths, including a mid-range Android phone on a constrained connection. Aim to show the usable search and list within 2.5 seconds on the agreed test profile. Let the map finish loading independently.

- Cancel obsolete searches, cluster crowded markers and paginate longer histories. Request only the dates being viewed. Cache static assets with versioned names. Never persist private page responses, chat histories or proof files in an offline cache.

- If the connection drops, leave the current view readable where safe. Block unsynchronized booking edits, offer a retry and recheck session permissions and availability on reconnect.

- Start with the existing five-minute maintenance schedule for expiry and reminder processing. Treat push as a convenience. The server’s recorded status and deadlines remain authoritative.

## 9. Trust and privacy before the pilot

- Ask the founding practitioner what details may appear publicly. Get permission for a name, photo, endorsement, address or origin story before publishing any of them. Involve them as a design partner only if they agree.

- Publish plain-language explanations of data collection, location use, retention, account deletion, complaints, booking rules and the support contact. Confirm who handles requests and when. Arrange appropriate privacy and professional review before collecting real information.

- Minimize data. Keep home addresses, contact information, credentials and messages out of analytics, error reports, map links and public profiles. Limit each record to its authorized participants. Test suspension, session expiry and reviewer revocation.

- Require additional protection for privileged access before a broader public release. Review short-lived administrator sessions, stronger authentication, audit records, upload validation, rate limiting and key rotation.

- Keep the product focused on discovery, scheduling and coordination. The pilot excludes clinical records, symptom triage, diagnosis, prescriptions, emergency response, automated treatment suggestions, insurance claims, integrated video calls and online payments.

## 10. Salem pilot playbook

### Conversation with the first practitioner

Use this as a working interview guide. There is no need to collect real patient files for a walkthrough.

1. How do people currently find the practice and ask for a time? Where are mistakes or delays most common?

2. Which services are suitable for the pilot? What are their Tamil and English names, fees, session lengths and required gaps?

3. Which address and map pin should patients see? Which Salem neighborhoods are covered for home visits? Does travel change the fee or the next available slot?

4. What should happen to a request received after closing? How long can a slot reasonably be held? What happens when a patient asks to reschedule?

5. Who checks messages and handles cancellations? Is a phone required for daily decisions, or would a desktop calendar be used too?

6. Which documents should a reviewer examine? What should patients be told about verification? Which profile fields should remain private?

7. Ask the practitioner to block a break, respond to two requests, move one visit and find tomorrow’s first booking. Observe where they hesitate before changing the design.

### Rollout stages

| Stage | Work | Exit condition |
| - | - | - |
| 0 · Review now | Edit this README and agree on pilot scope, wording and responsibilities. | The owner explicitly asks for implementation. |
| 1 · Prototype | Prepare desktop and phone views using isolated examples. Test with the practitioner and a few intended users, with permission. | People can find a service, distinguish a request from confirmation and change availability unaided. |
| 2 · Staging | Connect the web UI to an isolated backend. Test the same workflows across web and Android. | Core acceptance checks pass, including access controls, concurrency and recovery. |
| 3 · Invitation-only Salem pilot | Onboard a consenting verified practitioner. Start with a small invited group, suggested at 5–10 adult testers. Agree on support coverage and daily capacity. | The practice can manage demand, no critical issue remains open and the owner approves widening access. |
| 4 · Wider Salem availability | Invite more verified practices, refine neighborhoods and language, and review capacity weekly. | The owner and practitioners agree on service quality, reliable support and operating costs. |
| 5 · Chennai review | Reuse city configuration and validate coverage with local practices. | Enable bookings only after separate onboarding, support and launch approval. |

### What to measure

| Signal | Definition | Decision it informs |
| - | - | - |
| Search gaps | Searches returning no eligible practice or no suitable slot, separated by reason | Add coverage, improve hours or adjust an unclear filter |
| Booking completion | Successful requests divided by booking attempts, counting retries once | Find drop-off around sign-in, fees or slot selection |
| Response time | Median time from a request to a practitioner decision, with expired requests counted separately | Adjust the response window or staffing |
| Reliability | Conflicts, duplicate requests, missed reminders, mismatched status and failed submissions | Decide whether expansion is safe |
| Practitioner workload | Time to review requests and update a day’s hours, plus direct feedback | Simplify the busiest workflow |

With a small pilot, show counts beside percentages and review incidents individually. Avoid fine-grained reporting that could identify a patient. Pause new bookings if private records leak, overlapping visits are confirmed or the two platforms disagree about a confirmed appointment. Keep existing appointments accessible where safe, notify the responsible operator and verify the fix before reopening.

## 11. Acceptance checklist

- [ ] A fresh browser starts in Salem. Denying GPS leaves discovery usable. Switching to Chennai never mixes cities. Reopening an old saved Bengaluru location has a clear Salem reset.

- [ ] Map and list results match after filtering, panning and refreshing. Missing map tiles do not block booking. Map attribution stays visible on phone and desktop.

- [ ] The first real practice appears only after approval and consent. No test record, invented rating or private credential appears in a patient result.

- [ ] A patient can register on the web, use the same account on Android and recover access. Suspended accounts and revoked reviewers cannot access protected data.

- [ ] A web request appears on Android. A practitioner decision on Android updates the web view, and the reverse journey also works. The same messages and history appear on both clients.

- [ ] Two simultaneous requests cannot secure the same slot. Repeated submission cannot create duplicates. Price changes, expired holds, cancellations and unsuccessful reschedules are handled explicitly.

- [ ] The practitioner can independently manage clinic, home and online availability, fees, breaks, holidays and exceptions. Existing confirmed bookings remain protected.

- [ ] Chat is limited to participants. A completed visit allows one review. A cancelled visit allows none. A complaint reaches the owner.

- [ ] Notifications are checked with permission allowed, denied and revoked. An unsupported browser still has an inbox. No repeated reminder is sent for the same event.

- [ ] A reviewer can inspect proof and decide an application. Only the owner can add reviewers, suspend users and change platform rules. Stale approval attempts are rejected.

- [ ] Phone and desktop checks cover keyboard navigation, Tamil text wrapping, slow networks, offline recovery and a clean sign-out on a shared computer.

- [ ] The pilot owner has verified the support contact, data controls, booking rules, rollback procedure and readiness of the first practice.

## 12. Notes for the next revision

| Decision | Your edits |
| - | - |
| Keep for the first release | |
| Remove or postpone | |
| Practitioner feedback and actual service rules | |
| Salem localities, languages and public wording | |
| Dashboard, color or map changes | |
| Android bugs to fix separately | |
| Questions to resolve before building | |

**Current stopping point** — review and edit this plan. Implementation starts only after the owner requests it.

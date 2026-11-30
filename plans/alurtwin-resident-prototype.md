# AlurTwin Resident Prototype — Implementation Plan

## Goal

Build a high-fidelity, connected resident-only flood preparedness prototype in the existing React 19 + Vite + Tailwind CSS v4 app. The running experience will present one responsive phone screen at a time, with all 31 required named screens connected through realistic demo interactions.

The reference viewport is 390 × 844 px. Every screen and control will remain usable at 360 px wide. On wider browser canvases, the prototype will be centered in a phone-sized presentation shell; on narrow/mobile viewports it will fill the available width and height.

No backend, real authentication, live location, routing service, calls, notifications, or network requests will be added. All resident flows are fictional, local prototype state.

## Source Assets

- Copy the uploaded 2048 × 2048 AlurTwin JPEG into `public/assets/` as the unmodified source artwork.
- Create two optimized derivatives from that same source:
  - a tightly cropped full logo for Welcome and About, preserving the symbol, “ALURTWIN” wordmark, “digital twin” text, and proportions;
  - a tightly cropped symbol-only app mark, using the existing CCTV/pole/sensor/water symbol without redrawing it.
- The measured non-white artwork bounds are approximately x356–1702 and y424–1594; final crops will include a small safety margin and be visually checked to avoid clipping or retaining excess white.
- Keep the full source file in the repository so both crops remain traceable and replaceable.

## Technical Structure

### App architecture

Split the blank app into a small, explicit component structure:

- `src/App.tsx`: app shell, screen registry, shared demo state, navigation stack, hash/deep-link synchronization.
- `src/types.ts`: screen IDs and prototype-state types.
- `src/data/demoData.ts`: fictional Batu Belah content, MYT times, alerts, reports, shelters, members, preparedness content, and recovery records.
- `src/components/`: reusable phone shell, headers, bottom tabs, buttons, form rows, status badges, banners, cards, list rows, bottom sheets, progress indicators, map, timelines, and icons.
- `src/screens/`: grouped screen components for Entry, Alerts/Travel, Family/Help, Community, Preparedness, Recovery, and Settings.
- `src/index.css`: Tailwind import, Google Font imports, design tokens, base styles, safe-area helpers, map patterns, phone-shell behavior, focus states, and small motion transitions.

No router dependency is needed. Use a typed screen registry plus URL hash keys such as `#home`, `#alert-detail`, and `#flood-road-map`, with a history stack for consistent back actions. Hash routes make the three poster screens directly openable as standalone captures.

### Shared prototype state

Use a single React context/reducer (or reducer passed through the app shell) for coherent cross-screen updates:

- onboarding/sign-in status and selected sample area;
- incident stage: `under-review` or `field-confirmed`;
- connectivity: `online` or `offline`;
- notification preference;
- resident check-in status and timestamp;
- submitted community report and review state;
- private request draft/status;
- saved shelter/contact/guide content;
- offline queue states: Pending, Sending, Sent;
- checklist progress and quiz progress;
- clean-up joined state;
- lightweight presentation settings such as text size.

Persist demo state to `localStorage` so presentation changes survive refreshes. Demo controls can reset or switch key states deterministically.

### Responsive phone behavior

- Target a 390 px content width; use fluid horizontal padding and no hard widths that break at 360 px.
- Desktop presentation shell: max-width 390 px and height 844 px, with the active screen scrolling internally.
- Mobile browser: width 100%, min-height 100dvh, no decorative device chrome.
- Use safe-area insets for top headers, sticky form actions, and bottom navigation.
- Keep tap targets at least 48 × 48 px.
- Long forms use a sticky bottom action area that remains visible above the on-screen keyboard where supported.

## Design System

### Tokens

Define CSS variables and Tailwind-compatible utilities for:

- Navy `#1A3B4A`: brand, primary buttons, navigation accents.
- Ink `#102A36`: primary text.
- Deep teal `#0D635F`: selected controls and map actions.
- App background `#F4F8F9`.
- Surface `#FFFFFF`.
- Secondary text `#4B6571`.
- Outline/divider `#D8E4E8`.
- Water/map neutral `#DCEEF2`.
- Advisory surface/text `#FFF1D4` / `#783900`.
- Urgent surface/text `#FDEBEC` / `#A6272D`.
- Resolved surface/text `#E8F4ED` / `#245D49`.

### Type

- Import public Google fonts directly in CSS:
  - Manrope for UI.
  - IBM Plex Mono for sensor values, references, and timestamps.
- Use 28 px screen titles, 20 px section headings, 16 px body, and 14 px metadata, with compact but readable line heights.
- Support a default and larger text-size presentation setting without causing horizontal overflow at 360 px.

### Shared components

Build reusable components rather than styling each screen independently:

- `AppHeader`, `BackHeader`, `BottomTabs`, `ScreenLayout`.
- `PrimaryButton`, `SecondaryButton`, `IconButton`, `QuickAction`.
- `StatusBadge` with icon + explicit label for advisory, unverified, urgent, resolved, unknown, and offline states.
- `SimulationLabel`, shown compactly on incident-related screens.
- `AlertCard`, `SectionHeader`, `ListRow`, `EmptyState`, `InlineNotice`.
- `FormField`, `ChoiceCard`, `SegmentedControl`, `StickyActionBar`.
- `Timeline`, `ProgressSteps`, `ChecklistRow`.
- `MapCanvas`, `MapLegend`, `MapMarker`, `MapBottomSheet`.
- `Logo` supporting full and symbol variants from the source artwork.
- A consistent local SVG icon set with line weight and geometry matched to the interface.

Use subtle shadows only for floating controls, sheets, and the phone shell. Keep lists flat and divided; reserve tinted panels for warning, offline, status, or recovery emphasis.

## Distinctive Map System

Create an editable inline SVG-based fictional Batu Belah map rather than relying on an external map provider:

- subdued pale base with named roads;
- curving river in `#DCEEF2`;
- drainage points and short drain channels;
- landmarks such as Batu Belah Community Hall, Klinik Batu Belah, and a sample shelter;
- diagonal hatch pattern for flood-affected areas;
- a bold closure segment on Jalan Batu Belah;
- separate symbols for sensors, community reports, shelters, and road status;
- selected-road label;
- compact legend;
- map/list toggle and filter chips;
- recenter and search controls;
- tappable features opening reusable bottom sheets.

Map information changes with the incident state. Under review uses advisory styling and “Under review”; confirmed uses urgent styling and “Road closed · Field confirmed.” List mode communicates the same status without depending on map interpretation.

## 31 Named Screens

Each inventory item becomes one named screen ID and editable React screen component. Variants stay inside the same named screen and are driven by shared state, preserving exactly 31 primary screens.

### Entry

1. **Welcome** — full cropped logo on white, “Local flood alerts and road updates,” academic simulation notice, Get started, Sign in to demo, and direct Emergency & Shelters access.
2. **Demo Sign-In** — fictional resident profile, no credential fields, Continue as demo resident.
3. **Set Your Area** — Batu Belah selection, alternate sample area, location permission preview, decline/manual path, optional notifications.

### Home and alerts

4. **Home** — confirmed closure by default for poster readiness; selected area, latest update, dominant closure alert, map preview, Circle summary, FloodReady progress, quick actions, and an accessible quiet-day variant.
5. **Alerts & Reminders** — grouped local warnings, road updates, reminders, source/time/read status/saved area, plus empty state and notification settings link.
6. **Alert Detail** — presentation-ready incident view with affected area, action guidance, map thumbnail, View on map, Share with Circle, and a timeline containing:
   - 7:30 PM MYT Community report;
   - 7:32 PM MYT Sensor reading;
   - 7:32 PM MYT AI-assisted observation · Unverified;
   - 7:42 PM MYT Field confirmation.
     Under-review hides the final confirmation and uses advisory treatment; confirmed state shows the final road closure.

### Map and travel

7. **Flood & Road Map / TwinView** — presentation-ready map-first screen with search, recenter, map/list switch, all requested filters, legend, selected road, and feature sheet launchers.
8. **Map Feature Detail** — reusable sheet shown as a named full prototype state, with road/sensor/report variants and Journey Review link.
9. **Journey Review** — fictional origin/destination selection, usual and illustrative alternative routes, affected sections, update age, conditional Preview alternative route, stale/unknown labels, and Alternative unavailable state; never claim guaranteed safety.

### Family Circle

10. **Family Circle** — resident/member statuses, last check-ins, privacy note, No recent check-in state, Update my status, Share alert, and Send reminder.
11. **Update My Status** — I’m okay, I’m evacuating, I need help, optional note, audience preview, confirmation and timestamp; I need help also links separately to HelpLink.
12. **Manage Circle** — roles, invitation/pending states, fictional invite preview, visibility explanation, and remove confirmation.

### Private help

13. **HelpLink** — Request help, My requests, required assistance categories, responder privacy explanation, and persistent Emergency & Shelters access.
14. **New Private Request** — assistance type, area, number of people, optional note, sample contact method, shared-details preview, online send, and offline draft state.
15. **Request Tracker** — fictional reference and Received → Under review → Assigned → Completed progress, latest responder update, and update time.

### Community

16. **More** — simple grouped utility list under Prepare, Community, and Settings; Emergency & Shelters remains prominent.
17. **Community Pulse Feed** — reports grouped by area/incident, category, time, approximate map location, optional fictional photo treatment, verification, and Report flooding.
18. **New Community Report** — category choices, sample map pin, optional photo placeholder, short description, public visibility preview, submitted-for-review confirmation, and offline Saved on this phone state linked to queue.
19. **Community Report Detail** — approximate map, category, optional photo, timestamp, original observation separated from updates, review status, and no identity/exact-home disclosure.

### Emergency and preparedness

20. **Emergency & Shelters** — sample emergency contacts and fictional shelters, updated/saved times, Save for offline, and clearly marked call/directions previews. Reachable without sign-in.
21. **Shelter Detail** — fictional location, distance, accessibility, update time, confirmed/unknown opening status, Preview directions, Save for offline.
22. **FloodReady** — tip, checklist progress, Before/During/After stages, links to guides/checklists/flashcards/quiz, with active warnings visually prioritized.
23. **FloodReady Guide & Checklist** — reusable stage layout, short guidance, tappable checklist rows, locally saved progress.
24. **FloodReady Quiz** — one question at a time, progress, answer explanation, optional exit, and completion state.

### Recovery

25. **Flood Memory** — historical incident labels, area records, recurring-risk summary, previous recovery outcomes, and Prepare for the next flood.
26. **Past Incident Detail** — archived map, fictional peak water level, closure timeline, action taken, and recurring drainage issue link.
27. **Community Action / HealLoop** — Reported → Inspection planned → Action taken → Follow-up, with the follow-up inspection for the Batu Belah recurring drainage issue plus clean-ups and public project summaries.
28. **Activity Detail** — sample clean-up, meeting point, time, organiser, places, Join activity, joined state, and leave confirmation.
29. **Organise an Activity** — title, location, date, participant limit, notes, preview, and Submitted for review confirmation.

### Offline and settings

30. **Offline** — offline banner, last sync time, accessible saved contacts/shelters/guides, warning that road conditions may have changed, and queued reports with truthful Pending/Sending/Sent states.
31. **Settings & About** — saved areas, notifications, sound preview, privacy, text size, offline data, full logo, “ICT554 academic prototype,” copyright reference `IP/CR/10814`, and Demo controls for Under review, Field-confirmed closure, Offline, and Reset demo.

## Connected Journeys and State Transitions

Wire every primary button, tab, back action, row, confirmation, and requested journey:

1. Welcome → Set Your Area → Home → Alert Detail → Flood & Road Map → Journey Review.
2. Under-review alert → New Community Report → submitted confirmation → demo state changes to field-confirmed closure → Alert Detail → Share with Circle → Update My Status.
3. HelpLink → New Private Request → Request Tracker.
4. More → Emergency & Shelters → Shelter Detail/Save for offline → Offline → open saved Shelter Detail.
5. FloodReady → Guide & Checklist/complete item → FloodReady Quiz.
6. Flood Memory → Past Incident Detail → Community Action/HealLoop → Activity Detail/Join.

Bottom tabs remain exactly Home, Map, Circle, Help, More and navigate to their root screens. Nested screens retain the appropriate tab context and always expose a clear back action. Emergency & Shelters bypasses onboarding/auth checks.

Key simulated transitions:

- Report submission under review shows “Report submitted for review.”
- Switching to field-confirmed updates Home, Alert Detail, Map, Journey Review, Community Pulse, and Flood Memory consistently.
- Check-in updates Family Circle with the chosen status and a current MYT demo timestamp.
- Sending a private request creates a fictional reference and opens its tracker.
- Going offline converts report submission to a local draft/queue item; it cannot show Sent until connectivity returns and the demo sync advances it.
- Saving a shelter makes it available through Offline.
- Checklist and quiz progress update FloodReady.
- Joining/leaving an activity updates Activity Detail.

## Content and Accessibility Rules

- Plain English only; short resident-focused sentences and explicit action labels.
- All incident timestamps use `MYT`; sensor readings and timestamps use IBM Plex Mono.
- Every status colour includes an icon and visible text.
- Use semantic buttons, form labels, headings, lists, and live regions for confirmations.
- Ensure keyboard focus visibility, logical tab order, and non-colour map/status cues.
- Use `aria-label`s for icon-only controls and text equivalents for map symbols.
- Avoid exposing exact private locations or reporter identity.
- Mark all shelters, contacts, profiles, reports, routes, readings, and events as fictional/sample where context requires it.
- Repeatedly distinguish Simulation, Unverified, Field confirmed, Historical record, Offline, and Unknown.

## Presentation-Ready Poster Screens

Give extra visual refinement and dense-but-legible composition to:

- **Home** in the default confirmed-closure state;
- **Flood & Road Map / TwinView** with selected Jalan Batu Belah and visible legend;
- **Alert Detail** with the complete evidence timeline and field-confirmed state.

Each gets a direct hash route, deterministic default content, full 390 × 844 composition, and no dependency on completing earlier onboarding steps for capture.

## Verification

After implementation:

1. Run the project’s exact build script: `pnpm build`.
2. Run formatting through the repository script on changed source files as appropriate: `pnpm format`.
3. Verify the screen registry contains exactly 31 unique named screen IDs.
4. Check that every screen renders from a direct hash without crashing.
5. Exercise the six specified journeys and back navigation.
6. Check both 390 × 844 and 360 × 800 viewport layouts for horizontal overflow, obscured sticky actions, readable labels, and 48 px touch targets.
7. Verify the three poster screens in confirmed state and repeat Alert Detail/Map in under-review state.
8. Verify offline queue truthfulness: Pending while offline, no premature Sent state, and correct update after simulated reconnection.
9. Verify Emergency & Shelters is accessible from Welcome without sign-in.
10. Verify all incident timestamps show MYT and all simulation/unverified/confirmed/historical/unknown states have explicit labels.

## Scope Boundaries

- Resident experience only; no operator, responder, vendor, or admin controls.
- No backend or CMS because all data and actions are deliberately fictional and simulated.
- No real credentials, personal data, calls, directions, geolocation, push notifications, AI inference, sensor feeds, or emergency dispatch.
- No promise that a route is safe; route previews remain illustrative and conditional on update recency.
- No additional primary screens beyond the named 31; modal confirmations, bottom sheets, and state variants are reusable states within those screens.

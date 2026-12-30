# TrackIT — Team Roles & Task Breakdown

This document defines team ownership, deliverables, and the full task backlog required to complete the TrackIT platform and PBL submission.

**Primary language decisions:**
- **Web Prototype (`prototype/`):** **JavaScript** (`.jsx` / `.js` with `jsconfig.json`) — main reference for application modules and feature behavior.
- **UI Design & Landing Showcase (`apps/landing/`):** Three.js + Lenis scroll-driven showcase and visual design token source (`#080A0C` obsidian + `#FFD21F` school-bus yellow, high-contrast typography).
- **Mobile App (`apps/mobile/`):** **Flutter (Dart)** — final production app integrating all modules and UI design.

---

## Team Ownership

| Member | Primary Role | Owned Areas |
| :--- | :--- | :--- |
| **Soham** | Application Modules & Core Features | Transport/route logic, attendance & biometric workflows, safety alert flows, medical profiles, audio/siren/TTS, compliance rules (`prototype/`) |
| **Samarth** | UI Design System & Landing Page | Color/contrast system, typography, animations, 3D landing page showcase (`apps/landing/`), screen layouts & visual specs for Flutter |
| **Aryan** | Flutter Frontend & Database | Flutter UI/UX integration (`apps/mobile/`), Samarth design fidelity, Firestore/RTDB schema & security rules, CI/CD, Git & releases |
| **Dhanraj** | Flutter Backend & APIs | Firebase Auth, Cloud Functions, FCM push fan-out, live GPS telemetry streams, Razorpay/Cashfree UPI webhooks, backend testing |

---

## Task Breakdown by Owner

### 1. Soham — Application Modules & Core Features
- [x] Route optimization based on live student attendance (skip empty stops, nearest-neighbor ordering, fuel/cost/CO₂ savings)
- [x] Road distance optimization and route comparison logic (`RouteComparisonCard.jsx`)
- [x] Student RFID / Fingerprint / Face Match / BLE scan simulation (`ScanSimulatorModal.jsx`)
- [x] Student medical profiles and alert timeline (`AlertTimeline.jsx`)
- [x] Audio-visual accident siren with silence control, TTS scan announcements & intro/forum chimes (`soundEffects.js`)
- [x] Rebranded web prototype from SafarSafe to **TrackIT** with 3D background (`Scene3DBackground.jsx`, `three: ^0.188.0`) and `ForumIntroOverlay.jsx` (`0d6a8c7`)
- [ ] **Fee ledger module spec (private operators only):** Define invoice generation, reminders, UPI payment states (`pending | paid | overdue`), and receipt data (school-contracted vehicles stay bundled with school fees)
- [ ] **Compliance module spec:** Define document schemas and expiry alert thresholds (`DL`, `RC`, `fitness`, `permit`, `insurance`, `bg_check`)
- [ ] **Substitute-driver & leave workflow rules:** Define alert payloads when a driver/vehicle changes mid-week or a student marks leave before dispatch
- [ ] **Vendor performance scoring formula:** Define weights for on-time rate, missed stops, compliance gaps, and incident counts
- [ ] **Driver digital trip log spec:** Odometer, fuel liters, maintenance notes, and daily summary fields
- [ ] **PBL documentation & demo script:** Prepare end-to-end feature walkthrough, test scenarios, and validation checklist

### 2. Samarth — UI Design System & Landing Page
- [x] 3D scroll-driven landing showcase (`apps/landing/` — Three.js + Lenis, 8 narrative chapters)
- [x] Core visual identity tokens: `#080A0C` canvas, `#1B1F22` charcoal surface, `#FFD21F` school-bus yellow accent, `#F5F5F2` bone text, `#F04444` SOS red, `#4ADE80` OK green
- [ ] **Flutter design spec:** Document exact spacing, corner radii, button states, card hierarchy, icon weights, and dark-mode contrast ratios (WCAG AA+) for Parent, School, and Driver screens
- [ ] **Typography & font assets:** Provide/confirm final font pairing (`Big Shoulders Display` / `Inter` / `JetBrains Mono`) and weights to bundle in Flutter
- [ ] **Animation & micro-interaction specs:** Define motion specs for bus movement, SOS/accident siren visual pulse, boarding scan confirmation, and tab transitions
- [ ] **Simplified Driver UI layout:** High-contrast, large-touch-target layout designed for one-handed glanceable use
- [ ] **Landing page polish:** Update any sample copy, links, and APK/demo CTA in `apps/landing/` to point to the final TrackIT app and docs
- [ ] **App icon & splash branding:** Finalize TrackIT logo SVG/PNG assets for Android launcher, iOS icon set, and splash screen

### 3. Aryan & Dhanraj — Flutter App Integration & Final Delivery

#### Phase A — Prototype Parity & UI Integration (Current Focus)
- [x] Scaffold Flutter app (`apps/mobile/`) for Android, iOS, and Web
- [x] Port core seed data, Haversine/route optimization, ETA, attendance, and alert logic into Dart
- [x] Implement initial Parent, School, and Driver screens with live simulation and `TransitMap`
- [x] Apply Samarth's dark obsidian + `#FFD21F` safety yellow theme, `Big Shoulders Display` / `Inter` / `JetBrains Mono` fonts, `.glass` corner-bracket cards, and `ping-ring` / `warn` / `slide-in` animations to `apps/mobile/`
- [x] Migrate state management to **Riverpod** (`flutter_riverpod`) with `ITransportRepository` + `MockTransportRepository` (`Demo Mode`) and `TODO(Dhanraj - Backend)` / `TODO(Aryan - DB)` integration seams
- [x] **Port Soham's new JS modules into Flutter (`lib/core/`, `lib/parent/`, `lib/school/`, `lib/driver/`, `lib/shell/`):**
  - [x] `AlertTimelineWidget` (timestamped status progression for sickness/SOS/accident alerts)
  - [x] `RouteComparisonCard` widget (before vs. after distance, fuel, CO₂, cost)
  - [x] `RouteSavingsChart` widget (fleet round-trip distance & fuel savings)
  - [x] `ScanSimulatorModal` (interactive RFID / Fingerprint / Face verification flow; BLE removed to match `f6c5b8e`)
  - [x] Student medical profile badges/cards on Parent and Driver views
  - [x] Accident siren active bar with **Silence** control & Demo Mode banner
  - [ ] Native device audio chimes/siren & TTS playback (`audioplayers` / `flutter_tts`)
- [ ] **Polish UI to match Samarth's specs:** Bundle custom fonts, add animated pulse on active SOS/accident alerts, refine card borders/corner ticks and spacing
- [ ] **Add missing prototype screens/flows:** Driver trip logs (odometer/fuel/maintenance), compliance expiry list, private-operator UPI fee screen, multi-child switching polish

#### Phase B — Backend, Database & API Keys (Firebase)
> **Current status:** Not yet built. Both `prototype/` and `apps/mobile/` currently run in offline **Demo Mode** using local seed data.

**Database Schema & Storage Plan:**
- **Cloud Firestore (Operational & Relational Data):**
  - `schools/{schoolId}` — school profile, plan tier, active routes
  - `vendors/{vendorId}` — `schoolId`, vendor name, `performanceScore`
  - `vehicles/{vehicleId}` — `vendorId`, `regNumber`, `capacity`, `verified`
  - `drivers/{driverId}` — `vendorId`, name, phone, `operatorType` (`school_contracted` | `private`), `verified`
  - `routes/{routeId}` & `routes/{routeId}/stops/{stopId}` — stop coordinates, `geofenceRadius`, sequence, scheduled time
  - `students/{studentId}` — `schoolId`, `parentId`, `routeId`, `stopId`, `rfidTag`, `biometricId`, `bloodGroup`, `medicalNotes`, `attendanceStatus`
  - `trips/{tripId}` — `routeId`, `vehicleId`, `driverId`, `substituteDriverId`, `status` (`scheduled` | `active` | `delayed` | `completed` | `sos`), `startedAt`, `endedAt`
  - `boardingEvents/{eventId}` — `tripId`, `studentId`, `type` (`boarded` | `alighted`), `method` (`rfid` | `fingerprint` | `face_match`), `scannedAt`
  - `complianceDocs/{docId}` — `ownerType` (`driver` | `vehicle`), `ownerId`, `docType` (`dl` | `rc` | `fitness` | `permit` | `insurance` | `bg_check`), `storagePath`, `expiresAt`, `status`
  - `incidentLogs/{incidentId}` — `tripId`, `severity`, `description`, `timeline[]`, `createdAt`
  - `feeInvoices/{invoiceId}` — **private operators only** (`parentId`, `driverId`, `billingMonth`, `amountInr`, `status`, `pgOrderId`)
  - `tripLogs/{logId}` — driver odometer, fuel liters, maintenance notes
- **Firebase Realtime Database (Live Telemetry):**
  - `/liveLocations/{vehicleId}` → `{ lat, lng, speedKmh, headingDeg, updatedAt }` (throttled every 5–10s while moving)
- **Firebase Cloud Storage:**
  - `/compliance/{ownerId}/{docType}.pdf` and `/incidents/{incidentId}/` attachments

**API Keys & Backend Secrets Required (for Phase B):**
- **Firebase Project Config:** `flutterfire configure` (`google-services.json`, `GoogleService-Info.plist`, `firebase_options.dart`) + Auth Phone OTP enabled
- **Google Maps Platform:** `GOOGLE_MAPS_API_KEY` (Android/iOS Maps SDK + Routes API; restrict by package/bundle ID & SHA-1; store in `.env` / CI secrets, never commit real keys)
- **FCM (Push Alerts):** Firebase Cloud Messaging server credentials for Cloud Functions
- **UPI Payments (Private Operators):** Razorpay / Cashfree `KEY_ID` + `KEY_SECRET` + `WEBHOOK_SECRET` (stored in Firebase Functions Secrets, verified via HMAC)
- **Optional SMS/WhatsApp Fallback:** MSG91 / Twilio API key for critical SOS/missed-stop fallback alerts

**Implementation Checklist:**
- [ ] Create Firebase project (Auth, Firestore, Realtime Database, Cloud Functions, Cloud Messaging, Storage)
- [ ] Configure `flutterfire` for Android/iOS/Web and abstract demo data behind repository interfaces
- [ ] Implement Firebase Auth (Phone OTP for Parents/Drivers, Email/Role custom claims for School/Admin)
- [ ] Write Firestore & RTDB Security Rules scoped by `schoolId`, `vendorId`, and `parentId`
- [ ] Stream live GPS coordinates to RTDB (`/liveLocations/{vehicleId}`) with Android foreground service & OEM battery-optimization handling
- [ ] Deploy Cloud Functions (TypeScript/JS) for geofence evaluation, boarding scan attendance sync, compliance expiry checks, and FCM push fan-out
- [ ] Integrate offline-first local queue (Hive/SQLite) for Driver App scans and trip logs on low-connectivity routes
- [ ] Integrate Razorpay/Cashfree UPI checkout + idempotent webhook reconciliation for private operators only

#### Phase C — Testing, CI/CD & Release
- [x] GitHub Actions CI for Flutter (`analyze`, `test --coverage`, APK & Web builds)
- [x] GitHub Actions CI for JavaScript web prototype (`lint`, unit tests, Vite build)
- [x] Tag-based CD release workflow (`release.yml`) and Dependabot config
- [ ] Add unit & widget tests for every newly ported module (`AlertTimeline`, `RouteComparisonCard`, medical profiles, audio toggle)
- [ ] Field-test on physical Android devices (GPS drift, background survival, contrast in daylight, audio volume) — **Dhanraj: pull `main` and verify latest `prototype/` (`0d6a8c7`) + `apps/mobile/` changes**
- [ ] Tag and publish final release APK (`v1.0.0`) via GitHub Releases for PBL demo

---

## Ongoing Sync Workflow

Collaborators can continue updating their separate repos; pull changes safely before integrating:

```bash
git fetch safarsafe
git fetch samarth
git log safarsafe/main --oneline -n 5
git log samarth/main --oneline -n 5
```

- **Soham's changes** (`safarsafe/main`) → review & integrate into `prototype/` (JavaScript) and mirror feature specs into `apps/mobile/`.
- **Samarth's changes** (`samarth/main`) → review & integrate into `apps/landing/` and update Flutter theme/widget tokens in `apps/mobile/`.
- Keep `main` green via GitHub Actions on every push.

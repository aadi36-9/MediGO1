# MediGo (HealthID)

Patient-owned health ID for India. Hackathon prototype, healthcare and human welfare track.
React + Vite + Tailwind. UI by the team's designer (`src/components/medigo/`), data layer in `src/lib/api.js`.

```bash
npm install
npm run dev
```
Go live: see `DEPLOY.md`.

## Screens
- `/` patient site: landing, 10-step onboarding, workspace (overview, Health ID + QR, records, find care + booking + reschedule, travel plan).
- `/dashboard` hospital: scan patient QR, add visit entry, appointments, doctor availability.
- `/admin` Wakanda Medical Response System (sample data): doctors, disrupted bookings, requests, volunteers.
- `/appointments`, `/card`, `/share` etc.: earlier teal screens, still routed.

## How data is handled
- The full patient record (including questionnaire answers) is encrypted (AES-GCM) in IndexedDB on the patient's device.
- The shared Supabase table `kv` holds only: Health ID + name, appointments, notifications, visit-entry inbox, and an optional ciphertext backup.
- Hospitals add visit entries to the inbox. The patient approves them in Records.
- Sign-in on a new device: Health ID + the app-generated recovery code shown once at signup.
- All data in the demo is synthetic.

## Layout
- `src/lib/api.js` all data access
- `src/components/medigo/` the redesigned patient UI (MediGoApp, OnboardingModal, PatientApp)
- `src/pages/` hospital and legacy screens
- `supabase/schema.sql` one-table schema
- `figma-export/` original Next.js + Payload export (unused)

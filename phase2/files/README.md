# MediGo (HealthID)

Patient-owned health ID for India. Hackathon prototype, healthcare and human welfare track.
React + Vite + Tailwind, react-router, react-leaflet, qrcode.react, html5-qrcode.

```bash
npm install
npm run dev
```

## How data is handled
- The patient record is stored only on the patient's device, encrypted (AES-GCM) in IndexedDB.
- The shared server store (Supabase, one table) holds only: Health ID + name, appointments, and a visit-entry inbox. No medical history.
- Hospitals add visit entries to the inbox. The patient approves them in Records.
- Optional encrypted cloud backup: ciphertext only, key derived from an app-generated recovery code.
- All data in the demo is synthetic.

## Two-device demo (optional)
Create a Supabase project, run:
```sql
create table kv (key text primary key, value jsonb not null, updated_at timestamptz default now());
alter table kv enable row level security;
create policy "demo open" on kv for all using (true) with check (true);
```
Copy `.env.example` to `.env` and fill in the two values. The open policy is demo only.

## Layout
- `src/lib/api.js` all data access (storage, QR, hospitals via OpenStreetMap Overpass, appointments, backup, travel links)
- `src/pages/` one file per screen
- `src/components/ui.jsx` shared UI

## Phase 2: doctor unavailability + Wakanda Medical Response System
- `/admin`: doctors (mark unavailable/available), affected-appointment count, disrupted bookings, sample assistance requests, sample volunteers, attention flags. Buttons: "Load sample bookings", "Reset demo".
- `/appointments`: patient view with notifications; a disrupted booking offers other doctors/slots. Rescheduling marks the old booking `rescheduled` (hidden from the hospital list, shown struck through for the patient) and creates one new active booking.
- Doctors are a deterministic static roster per hospital id (3 each). Blood requests and volunteers are sample data; assigning a volunteer is simulated (stored under `wk:state`).
- New api.js exports: `getDoctorRoster`, `markDoctorUnavailable`, `markDoctorAvailable`, `getRescheduleOptions`, `rescheduleAppointment`, `getAppointmentsForPatient`, `getNotifications`, `markNotificationsRead`, `getCrisisOverview`, `assignVolunteer`, `seedDemoAppointments`, `resetPhase2Demo`. `bookAppointment` now auto-assigns an available doctor.

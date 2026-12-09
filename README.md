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

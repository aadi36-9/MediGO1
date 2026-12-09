# Go live: Supabase + Vercel (about 10 minutes)

## 1. Supabase (one table)
1. Supabase dashboard > SQL Editor > New query. Paste `supabase/schema.sql`. Run.
2. Table Editor should now show an empty `kv` table.
3. Project Settings > API: copy the Project URL and the `anon` key (or the `sb_publishable_...` key). Never use `service_role`.

## 2. Test locally
```bash
npm install
cp .env.example .env      # fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```
Create an account at `/`. In Supabase > Table Editor > `kv` you should see rows `reg:<id>` and `vault:<id>` (ciphertext only).
No rows = the env vars are not loaded. Restart `npm run dev` after editing `.env`.

## 3. Push to GitHub
```bash
git add -A
git commit -m "Integrate MediGo UI with data layer, Phase 2, deploy config"
git push origin main
```
Never commit `.env`. It is already in `.gitignore`.

## 4. Deploy on Vercel
1. vercel.com > Add New > Project > import `aadi36-9/MediGO1`.
2. Framework preset: Vite. Build command `npm run build`, output `dist`.
3. Environment Variables: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production. Vite bakes them in at build time, so add them BEFORE the first deploy (or redeploy after adding).
4. Deploy. `vercel.json` rewrites all paths to `index.html` so `/dashboard` and `/admin` survive a refresh. HTTPS is required for the camera QR scanner; Vercel provides it.

## 5. Two-device check (do this before judging)
1. Phone: open the site, create an account, Find care > Book a hospital.
2. Laptop: open `<site>/dashboard`, pick the same hospital. The booking appears within a few seconds.
3. Laptop: scan or paste the patient's QR, add a visit entry. Phone: Records shows it as pending. Approve it.
4. Laptop: `<site>/admin` > Load sample bookings > mark the first doctor unavailable. Phone: Find care shows the red card. Choose new slot.

## Known limits
- The open RLS policy is demo only. Anyone with the key can overwrite or delete rows.
- Sign-in uses Health ID + recovery code (no passwords, no server accounts).
- `figma-export/` holds the original Next.js + Payload export. It is not used by the live app.

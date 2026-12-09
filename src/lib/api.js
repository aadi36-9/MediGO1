// MediGo real data layer. Drop-in replacement for src/lib/api.js (same exports, same signatures).
//
// Storage model
//  - Patient record: encrypted (AES-GCM, non-extractable key) in IndexedDB on THIS device only.
//  - Shared store (Supabase if env set, else localStorage): only Health ID + name registry,
//    appointments, and visit-entry inbox. No medical history ever leaves the device.
//  - Hospital visit entries go to the inbox. The patient's device merges them as "pending",
//    patient approves/rejects in Records.
//
// Env (optional): VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY. See SETUP.md for the one-table SQL.

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const SB_URL = env.VITE_SUPABASE_URL;
const SB_KEY = env.VITE_SUPABASE_ANON_KEY;
const clone = (x) => structuredClone(x);
const ls = () => (typeof localStorage !== 'undefined' ? localStorage : null);

// ---------- Health ID (11 random digits + Luhn check digit) ----------
const luhnDigit = (payload) => {
  let sum = 0;
  for (let i = 0; i < payload.length; i++) {
    let d = +payload[payload.length - 1 - i];
    if (i % 2 === 0) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
};
export const isValidHealthId = (id) => /^\d{12}$/.test(id) && luhnDigit(id.slice(0, 11)) === +id[11];
const newHealthId = () => {
  const b = crypto.getRandomValues(new Uint8Array(11));
  const p = Array.from(b, (x) => x % 10).join('');
  return p + luhnDigit(p);
};

// ---------- Encrypted local vault (IndexedDB + Web Crypto) ----------
const openDB = () => new Promise((res, rej) => {
  const r = indexedDB.open('medigo', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('keys'); r.result.createObjectStore('vault'); };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
let dbP;
const idb = async (store, mode, fn) => {
  const d = await (dbP ||= openDB());
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
  });
};
let keyP;
const getKey = () => (keyP ||= (async () => {
  let k = await idb('keys', 'readonly', (s) => s.get('master'));
  if (!k) {
    k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await idb('keys', 'readwrite', (s) => s.put(k, 'master'));
  }
  return k;
})());
const seal = async (obj) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getKey(), new TextEncoder().encode(JSON.stringify(obj)));
  return { iv, ct };
};
const unseal = async ({ iv, ct }) =>
  JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await getKey(), ct)));
const vaultPut = async (p) => { const rec = await seal(p); await idb('vault', 'readwrite', (s) => s.put(rec, p.id)); };
const vaultGet = async (id) => {
  const rec = await idb('vault', 'readonly', (s) => s.get(id));
  return rec ? unseal(rec) : null;
};

const currentId = () => ls()?.getItem('medigo.currentId') || null;
const setCurrentId = (id) => ls()?.setItem('medigo.currentId', id);

// ---------- Shared store: Supabase REST, localStorage fallback ----------
const sb = async (path, init = {}) => {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`Shared store error ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
};
const shared = {
  async put(key, value) {
    if (SB_URL && SB_KEY) return sb('kv', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ key, value }) });
    ls()?.setItem('medigo.shared.' + key, JSON.stringify(value));
  },
  async get(key) {
    if (SB_URL && SB_KEY) { const r = await sb(`kv?key=eq.${encodeURIComponent(key)}&select=value`); return r?.[0]?.value ?? null; }
    const v = ls()?.getItem('medigo.shared.' + key);
    return v ? JSON.parse(v) : null;
  },
  async list(prefix) {
    if (SB_URL && SB_KEY) return (await sb(`kv?key=like.${encodeURIComponent(prefix + '*')}&select=key,value`)) || [];
    const l = ls(); const out = [];
    if (!l) return out;
    for (let i = 0; i < l.length; i++) {
      const k = l.key(i);
      if (k.startsWith('medigo.shared.' + prefix)) out.push({ key: k.slice(14), value: JSON.parse(l.getItem(k)) });
    }
    return out;
  },
  async del(key) {
    if (SB_URL && SB_KEY) return sb(`kv?key=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
    ls()?.removeItem('medigo.shared.' + key);
  },
};

// ---------- Demo seed (synthetic) ----------
const DEMO = {
  name: 'Rohan Deshmukh', dob: '1994-03-12', sex: 'Male', phone: '9876500012',
  bloodGroup: 'B+', allergies: ['Penicillin'], conditions: ['Type 2 diabetes'], medications: ['Metformin 500mg'],
  emergencyContact: { name: 'Meera Deshmukh', phone: '9876500013', relation: 'Spouse' },
};
let seeding;
function ensurePatient() {
  // memoised so two simultaneous first calls (React strict mode) seed only once
  return (seeding ||= (async () => {
    try {
      if (currentId() && (await vaultGet(currentId()))) return;
      await createPatient({ ...DEMO, demo: true });
    } finally { seeding = null; }
  })());
}

// ---------- Patient API ----------
export async function createPatient(data) {
  if (!data?.name) throw new Error('Name is required');
  let id = newHealthId();
  while (await vaultGet(id)) id = newHealthId();
  const p = { ...data, id, visits: [], reports: [] };
  await vaultPut(p);
  setCurrentId(id);
  await shared.put('reg:' + id, { id, name: data.name }).catch(() => {});
  return clone(p);
}

export async function getPatient(id) {
  if (!id) { await ensurePatient(); id = currentId(); }
  const p = await vaultGet(id);
  if (p) {
    // merge hospital visit entries waiting in the inbox (arrive as pending)
    let inbox = [];
    try { inbox = await shared.list(`inbox:${id}:`); } catch { /* offline: skip */ }
    if (inbox.length) {
      const known = new Set(p.visits.map((v) => v.id));
      const fresh = inbox.map((r) => r.value).filter((v) => !known.has(v.id));
      p.visits = [...fresh, ...p.visits];
      await vaultPut(p);
      await Promise.all(inbox.map((r) => shared.del(r.key).catch(() => {})));
    }
    return clone(p);
  }
  // Not on this device: hospital side. Only the registry (id + name) is visible.
  const reg = await shared.get('reg:' + id).catch(() => null);
  if (!reg) throw new Error('Patient not found');
  return { id, name: reg.name, visits: [], reports: [] };
}

export async function updatePatient(id, patch) {
  const p = await vaultGet(id);
  if (p) {
    const next = { ...p, ...patch, id };
    await vaultPut(next);
    return clone(next);
  }
  // Hospital write: new visits go to the patient's inbox for approval. Nothing else is writable.
  const reg = await shared.get('reg:' + id).catch(() => null);
  if (!reg) throw new Error('Patient not found');
  const entries = (patch.visits || []).filter((v) => v.status === 'pending');
  await Promise.all(entries.map((v) => shared.put(`inbox:${id}:${v.id}`, v)));
  return { id, name: reg.name, visits: patch.visits || [], reports: [] };
}

// ---------- QR payload (HID1:<base64 json>) ----------
const b64e = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
const QR_MAX = 2200; // chars; keeps the QR scannable (hard limit ~2.9 KB)

export async function getQrPayload(id, { fields, expiryHours = 24 }) {
  const p = await getPatient(id);
  const data = {};
  fields.forEach((f) => { data[f] = f === 'reports' ? `${p.reports.length} photo(s) on patient device` : p[f]; });
  const out = 'HID1:' + b64e(JSON.stringify({ id: p.id, name: p.name, data, exp: Date.now() + expiryHours * 3600e3 }));
  if (out.length > QR_MAX) throw new Error('Too much data for one QR code. Untick a few fields.');
  return out;
}

export async function parseQrPayload(str) {
  if (!str || !str.trim().startsWith('HID1:')) throw new Error('Not a HealthID QR code');
  let o;
  try { o = JSON.parse(b64d(str.trim().slice(5))); } catch { throw new Error('QR payload is corrupted'); }
  if (o.exp < Date.now()) throw new Error('This QR has expired');
  if (!isValidHealthId(o.id)) throw new Error('Invalid Health ID in QR');
  return o; // { id, name, data, exp }
}

// ---------- Hospitals: OpenStreetMap Overpass + Haversine ----------
const FALLBACK = [
  { id: 'h1', name: 'Ruby Hall Clinic', lat: 18.5314, lng: 73.8774, phone: '020 6645 5100' },
  { id: 'h2', name: 'KEM Hospital', lat: 18.5196, lng: 73.8744, phone: '020 2621 7300' },
  { id: 'h3', name: 'Sahyadri Hospital, Deccan', lat: 18.5163, lng: 73.8412, phone: '020 6721 3000' },
  { id: 'h4', name: 'Deenanath Mangeshkar Hospital', lat: 18.5018, lng: 73.8286, phone: '020 4015 1000' },
];
const DEMO_NAMES = { h1: /ruby hall/i, h2: /kem/i, h3: /sahyadri/i, h4: /deenanath/i }; // dashboard demo ids
const hospitalIndex = new Map(FALLBACK.map((h) => [h.id, h.name]));

const km = (a, b) => {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

async function overpass(lat, lng, radius) {
  const q = `[out:json][timeout:15];(node["amenity"="hospital"](around:${radius},${lat},${lng});way["amenity"="hospital"](around:${radius},${lat},${lng}););out center 40;`;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), signal: ctl.signal });
    if (!r.ok) throw new Error('Overpass ' + r.status);
    const j = await r.json();
    return j.elements
      .map((e) => ({
        id: `osm-${e.type}-${e.id}`,
        name: e.tags?.name,
        lat: e.lat ?? e.center?.lat,
        lng: e.lon ?? e.center?.lon,
        phone: e.tags?.phone || e.tags?.['contact:phone'] || null,
      }))
      .filter((h) => h.name && h.lat != null);
  } finally { clearTimeout(t); }
}

export async function getNearbyHospitals({ lat = 18.5204, lng = 73.8567 } = {}) {
  const origin = { lat, lng };
  const cacheKey = `medigo.hosp.${lat.toFixed(2)},${lng.toFixed(2)}`;
  let list;
  try { const c = sessionStorage.getItem(cacheKey); if (c) list = JSON.parse(c); } catch { /* no cache */ }
  if (!list) {
    try {
      list = await overpass(lat, lng, 8000);
      if (!list.length) list = await overpass(lat, lng, 25000);
      list.forEach((h) => { h.source = 'osm'; });
      try { sessionStorage.setItem(cacheKey, JSON.stringify(list)); } catch { /* ignore */ }
    } catch { list = []; }
  }
  if (!list.length) list = FALLBACK.map((h) => ({ ...h, source: 'fallback' }));
  list.forEach((h) => hospitalIndex.set(h.id, h.name));
  return list
    .map((h) => ({ ...h, distanceKm: +km(origin, h).toFixed(1) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 15);
}

// ---------- Appointments (shared store) ----------
export async function bookAppointment({ patientId, hospitalId, date, time, reason }) {
  if (!hospitalId || !date || !time) throw new Error('Hospital, date and time are required');
  const reg = await shared.get('reg:' + patientId).catch(() => null);
  const local = await vaultGet(patientId);
  const id = 'a' + Date.now() + Math.random().toString(36).slice(2, 5);
  const appt = {
    id, hospitalId, hospitalName: hospitalIndex.get(hospitalId) || hospitalId, patientId,
    patientName: local?.name || reg?.name || 'Unknown', date, time, reason: reason || '', status: 'pending',
  };
  await shared.put('appt:' + id, appt);
  return { ...appt, ref: 'APT-' + id.slice(-6).toUpperCase() };
}

export async function getAppointmentsForHospital(hospitalId) {
  const rows = (await shared.list('appt:')).map((r) => r.value);
  const demo = DEMO_NAMES[hospitalId];
  return rows
    .filter((a) => a.hospitalId === hospitalId || (demo && demo.test(a.hospitalName || '')))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

// ---------- Report photos (local, max 5, compressed) ----------
const toDataUrl = async (file) => {
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.7);
  } catch {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
};
export async function addReportImage(patientId, file) {
  const p = await vaultGet(patientId);
  if (!p) throw new Error('Patient not found');
  if (p.reports.length >= 5) throw new Error('Maximum 5 report photos allowed');
  p.reports.push({ id: 'r' + Date.now() + Math.random().toString(36).slice(2, 5), name: file.name, url: await toDataUrl(file) });
  await vaultPut(p);
  return clone(p);
}

// ---------- Encrypted cloud backup (zero-knowledge, optional) ----------
// Server stores only ciphertext. Key comes from a recovery code the patient keeps (PBKDF2 -> AES-GCM).
// Report photos are NOT backed up (size); they stay on the device.
const u8b = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const b8u = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
const passKey = async (pass, salt) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
};
// 16 chars from a 32-letter alphabet = 80 bits. Generate it, never let users pick a weak one.
export const generateRecoveryCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('').match(/.{4}/g).join('-');

export async function backupVault(id, recoveryCode) {
  if (!recoveryCode || recoveryCode.replace(/-/g, '').length < 16) throw new Error('Recovery code too short');
  const p = await vaultGet(id);
  if (!p) throw new Error('Patient not found on this device');
  const { reports, ...core } = p; void reports;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(recoveryCode, salt), new TextEncoder().encode(JSON.stringify(core))));
  await shared.put('vault:' + id, { v: 1, salt: u8b(salt), iv: u8b(iv), ct: u8b(ct), at: Date.now() });
  return { at: Date.now() };
}

export async function restoreVault(id, recoveryCode) {
  if (!isValidHealthId(id)) throw new Error('Invalid Health ID');
  const row = await shared.get('vault:' + id);
  if (!row) throw new Error('No backup found for this ID');
  let core;
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b8u(row.iv) }, await passKey(recoveryCode, b8u(row.salt)), b8u(row.ct));
    core = JSON.parse(new TextDecoder().decode(pt));
  } catch { throw new Error('Wrong recovery code'); }
  const p = { ...core, id, reports: [] };
  await vaultPut(p);
  setCurrentId(id);
  return clone(p);
}

// ---------- Medical tourism (deep links) ----------
const STAY = { 'Knee replacement': 10, 'Cardiac bypass (CABG)': 14, 'Cataract surgery': 3, 'Dental implants': 5, 'IVF cycle': 12 };
export const PROCEDURES = Object.keys(STAY);

export function buildTravelLinks({ procedure, origin, destination, date, hospitalName }) {
  const stayDays = STAY[procedure] ?? 7;
  const city = destination.split(',').pop().trim();
  const out = new Date(new Date(date).getTime() + stayDays * 864e5).toISOString().slice(0, 10);
  const q = encodeURIComponent;
  return {
    stayDays,
    flights: `https://www.google.com/travel/flights?q=${q(`Flights from ${origin} to ${city} on ${date}`)}`,
    hotels: `https://www.google.com/maps/search/${q('hotels near ' + (hospitalName || destination))}`,
    booking: `https://www.booking.com/searchresults.html?ss=${q(hospitalName ? `${hospitalName} ${city}` : city)}&checkin=${date}&checkout=${out}`,
  };
}

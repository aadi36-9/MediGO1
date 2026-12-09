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
const SB_URL = (env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SB_KEY = (env.VITE_SUPABASE_ANON_KEY || '').trim();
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
    // Legacy anon keys are JWTs and go in both headers. New sb_publishable_ keys are not JWTs: apikey header only.
    headers: { apikey: SB_KEY, ...(SB_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SB_KEY}` } : {}), 'Content-Type': 'application/json', ...(init.headers || {}) },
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

// ---------- Doctors (static roster per hospital + availability overrides in shared store) ----------
const POOL = [
  ['Dr. Anita Kulkarni', 'General Medicine'], ['Dr. Rahul Joshi', 'Cardiology'], ['Dr. Sneha Patil', 'Orthopaedics'],
  ['Dr. Imran Shaikh', 'Paediatrics'], ['Dr. Meera Nair', 'Gynaecology'], ['Dr. Vikram Rao', 'Neurology'],
  ['Dr. Kavita Deshpande', 'Dermatology'], ['Dr. Arjun Mehta', 'ENT'],
];
const hash = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
// Deterministic: same hospital id always gives the same 3 doctors on every device.
export function getDoctorRoster(hospitalId) {
  const start = hash(String(hospitalId));
  return [0, 1, 2].map((i) => {
    const [name, specialty] = POOL[(start + i * 3) % POOL.length];
    return { id: `${hospitalId}:d${i + 1}`, hospitalId, name, specialty };
  });
}
async function rosterWithStatus(hospitalId) {
  const rows = await shared.list('doctor:').catch(() => []);
  const ov = new Map(rows.map((r) => [r.key.slice(7), r.value]));
  return getDoctorRoster(hospitalId).map((d) => ({ ...d, available: ov.get(d.id)?.available !== false, reason: ov.get(d.id)?.reason || '' }));
}
const findDoctor = (doctorId) => {
  const hospitalId = String(doctorId).replace(/:d\d$/, '');
  return getDoctorRoster(hospitalId).find((d) => d.id === doctorId) || null;
};

// ---------- Appointments (shared store) ----------
// status: pending (active booking) | doctor_unavailable (disrupted, patient must pick a new slot)
//         | rescheduled (superseded by a new booking, NOT active) | cancelled
export const ACTIVE_STATUSES = ['pending', 'confirmed'];
const isActive = (a) => ACTIVE_STATUSES.includes(a.status);
const allAppts = async () => (await shared.list('appt:')).map((r) => r.value);
const takenAt = (appts, doctorId, date, time, exceptId) =>
  appts.some((a) => a.doctorId === doctorId && a.date === date && a.time === time && isActive(a) && a.id !== exceptId);

export async function bookAppointment({ patientId, hospitalId, date, time, reason, doctorId }) {
  if (!hospitalId || !date || !time) throw new Error('Hospital, date and time are required');
  const reg = await shared.get('reg:' + patientId).catch(() => null);
  const local = await vaultGet(patientId);
  const roster = await rosterWithStatus(hospitalId);
  const appts = await allAppts();
  let doc;
  if (doctorId) {
    doc = roster.find((d) => d.id === doctorId);
    if (!doc) throw new Error('Doctor not found at this hospital');
    if (!doc.available) throw new Error(doc.name + ' is unavailable');
  } else {
    // auto-assign: available doctor with the fewest active bookings who is free at this slot
    const load = (d) => appts.filter((a) => a.doctorId === d.id && isActive(a)).length;
    doc = roster.filter((d) => d.available && !takenAt(appts, d.id, date, time)).sort((a, b) => load(a) - load(b))[0];
    if (!doc) throw new Error('No doctor is available at this hospital for that slot. Try another time.');
  }
  if (takenAt(appts, doc.id, date, time)) throw new Error('That slot is already booked for ' + doc.name);
  const id = 'a' + Date.now() + Math.random().toString(36).slice(2, 5);
  const appt = {
    id, hospitalId, hospitalName: hospitalIndex.get(hospitalId) || hospitalId, patientId,
    doctorId: doc.id, doctorName: doc.name, specialty: doc.specialty,
    patientName: local?.name || reg?.name || 'Unknown', date, time, reason: reason || '', status: 'pending',
  };
  await shared.put('appt:' + id, appt);
  return { ...appt, ref: 'APT-' + id.slice(-6).toUpperCase() };
}

// Hospital dashboard list. Superseded (rescheduled) rows are hidden so only the live booking shows.
export async function getAppointmentsForHospital(hospitalId, { includeHistory = false } = {}) {
  const rows = await allAppts();
  const demo = DEMO_NAMES[hospitalId];
  return rows
    .filter((a) => a.hospitalId === hospitalId || (demo && demo.test(a.hospitalName || '')))
    .filter((a) => includeHistory || a.status !== 'rescheduled')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export async function getAppointmentsForPatient(patientId) {
  return (await allAppts())
    .filter((a) => a.patientId === patientId)
    .map((a) => ({ ...a, ref: 'APT-' + a.id.slice(-6).toUpperCase() }))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

// ---------- Notifications (in-app, shared store) ----------
async function notify(patientId, type, message, apptId) {
  const id = 'n' + Date.now() + Math.random().toString(36).slice(2, 6);
  await shared.put(`notif:${patientId}:${id}`, { id, patientId, type, message, apptId, createdAt: Date.now(), read: false });
}
export async function getNotifications(patientId) {
  return (await shared.list(`notif:${patientId}:`)).map((r) => r.value).sort((a, b) => b.createdAt - a.createdAt);
}
export async function markNotificationsRead(patientId) {
  for (const n of await getNotifications(patientId)) if (!n.read) await shared.put(`notif:${patientId}:${n.id}`, { ...n, read: true });
}

// ---------- Doctor unavailability + rescheduling (Phase 2 surprise) ----------
export async function markDoctorUnavailable(doctorId, reason = 'Emergency leave') {
  const doc = findDoctor(doctorId);
  if (!doc) throw new Error('Doctor not found');
  await shared.put('doctor:' + doctorId, { available: false, reason, at: Date.now() });
  const affected = [];
  for (const a of await allAppts()) {
    if (a.doctorId !== doctorId || !isActive(a)) continue;
    const next = { ...a, status: 'doctor_unavailable', disruptedAt: Date.now(), disruptReason: reason };
    await shared.put('appt:' + a.id, next);
    await notify(a.patientId, 'doctor_unavailable',
      `${doc.name} is unavailable. Your appointment on ${a.date} at ${a.time} (${a.hospitalName}) needs a new slot.`, a.id);
    affected.push(next);
  }
  return { doctor: { ...doc, available: false, reason }, affected, count: affected.length };
}

// Doctor returns. Already-disrupted bookings stay disrupted: the patient must still choose.
export async function markDoctorAvailable(doctorId) {
  if (!findDoctor(doctorId)) throw new Error('Doctor not found');
  await shared.put('doctor:' + doctorId, { available: true, at: Date.now() });
  return { ...(findDoctor(doctorId)), available: true };
}

const SLOTS = ['09:00', '11:00', '15:00', '17:00'];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Alternatives for a disrupted/active booking: other available doctors (same hospital), next 3 days.
export async function getRescheduleOptions(apptId) {
  const a = await shared.get('appt:' + apptId);
  if (!a) throw new Error('Appointment not found');
  if (!isActive(a) && a.status !== 'doctor_unavailable') throw new Error('This appointment cannot be rescheduled');
  const roster = (await rosterWithStatus(a.hospitalId)).filter((d) => d.available);
  const appts = await allAppts();
  const today = ymd(new Date());
  const startStr = a.date > today ? a.date : today;
  const out = [];
  for (let day = 0; day < 3; day++) {
    const d = new Date(startStr + 'T00:00:00'); d.setDate(d.getDate() + day);
    const date = ymd(d);
    for (const doc of roster) for (const time of SLOTS) {
      if (date === today && time <= new Date().toTimeString().slice(0, 5)) continue; // no past slots today
      if (takenAt(appts, doc.id, date, time)) continue;
      out.push({ doctorId: doc.id, doctorName: doc.name, specialty: doc.specialty, date, time });
    }
  }
  return out;
}

export async function rescheduleAppointment(apptId, { doctorId, date, time }) {
  const old = await shared.get('appt:' + apptId);
  if (!old) throw new Error('Appointment not found');
  if (!isActive(old) && old.status !== 'doctor_unavailable') throw new Error('This appointment was already rescheduled or cancelled');
  if (!doctorId || !date || !time) throw new Error('Doctor, date and time are required');
  const doc = (await rosterWithStatus(old.hospitalId)).find((d) => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found at this hospital');
  if (!doc.available) throw new Error(doc.name + ' is unavailable. Pick another doctor.');
  if (takenAt(await allAppts(), doctorId, date, time, old.id)) throw new Error('That slot was just taken. Pick another.');
  const id = 'a' + Date.now() + Math.random().toString(36).slice(2, 5);
  const next = {
    ...old, id, doctorId: doc.id, doctorName: doc.name, specialty: doc.specialty, date, time, status: 'pending',
    rescheduledFrom: old.id, disruptedAt: undefined, disruptReason: undefined,
  };
  delete next.disruptedAt; delete next.disruptReason; delete next.rescheduledTo;
  await shared.put('appt:' + id, next);
  try {
    await shared.put('appt:' + old.id, { ...old, status: 'rescheduled', rescheduledTo: id, rescheduledAt: Date.now() });
  } catch (e) {
    await shared.del('appt:' + id).catch(() => {}); // never leave two live bookings
    throw e;
  }
  await notify(old.patientId, 'rescheduled',
    `Confirmed: ${doc.name} on ${date} at ${time} (${old.hospitalName}). Your old booking is cancelled.`, id);
  return { old: { ...old, status: 'rescheduled', rescheduledTo: id }, next: { ...next, ref: 'APT-' + id.slice(-6).toUpperCase() } };
}

export async function getDoctorsStatus(hospitalId) {
  const roster = await rosterWithStatus(hospitalId);
  const appts = await allAppts();
  return roster.map((d) => ({ ...d, activeBookings: appts.filter((a) => a.doctorId === d.id && isActive(a)).length }));
}

// ---------- Wakanda Medical Response System (admin overview; sample data + simulated actions) ----------
const REQUESTS = [
  { id: 'r1', kind: 'Blood', detail: 'O negative, 2 units, surgery tonight', priority: 'critical', place: 'Pune' },
  { id: 'r2', kind: 'Blood', detail: 'B positive platelets, 1 unit', priority: 'high', place: 'Pimpri' },
  { id: 'r3', kind: 'Oxygen', detail: 'Cylinder refill for home patient', priority: 'high', place: 'Kothrud' },
  { id: 'r4', kind: 'Medicine pickup', detail: 'Insulin pickup for elderly patient', priority: 'normal', place: 'Baner' },
  { id: 'r5', kind: 'Transport', detail: 'Dialysis visit, wheelchair help', priority: 'normal', place: 'Hadapsar' },
];
const VOLUNTEERS = [
  { id: 'v1', name: 'Neha Kulkarni', skill: 'Blood donor (O-)', area: 'Pune' },
  { id: 'v2', name: 'Sameer Pawar', skill: 'Driver, own vehicle', area: 'Kothrud' },
  { id: 'v3', name: 'Priya Iyer', skill: 'Nurse, first aid', area: 'Baner' },
  { id: 'v4', name: 'Aman Shah', skill: 'Medicine delivery', area: 'Hadapsar' },
  { id: 'v5', name: 'Farah Khan', skill: 'Blood donor (B+)', area: 'Pimpri' },
];
const WK = 'wk:state';
const wkState = async () => (await shared.get(WK).catch(() => null)) || { assigned: {} }; // { requestId: volunteerId }

export async function assignVolunteer(requestId, volunteerId) {
  const st = await wkState();
  if (!REQUESTS.some((r) => r.id === requestId) || !VOLUNTEERS.some((v) => v.id === volunteerId)) throw new Error('Unknown request or volunteer');
  if (Object.values(st.assigned).includes(volunteerId)) throw new Error('Volunteer is already on another task');
  if (st.assigned[requestId]) throw new Error('Request already has a volunteer');
  st.assigned[requestId] = volunteerId;
  await shared.put(WK, st);
}

const PRIO = { critical: 0, high: 1, normal: 2 };
export async function getCrisisOverview(hospitals = []) {
  const appts = await allAppts();
  const seen = new Map();
  [...hospitals, ...appts.map((a) => ({ id: a.hospitalId, name: a.hospitalName }))].forEach((h) => { if (!seen.has(h.id)) seen.set(h.id, { id: h.id, name: h.name }); });
  const hs = [...seen.values()].slice(0, 6);
  const doctorsByHospital = [];
  for (const h of hs) {
    const doctors = (await rosterWithStatus(h.id)).map((d) => ({ ...d, activeBookings: appts.filter((a) => a.doctorId === d.id && isActive(a)).length }));
    doctorsByHospital.push({ ...h, doctors });
  }
  const allDocs = doctorsByHospital.flatMap((h) => h.doctors);
  const disrupted = appts.filter((a) => a.status === 'doctor_unavailable').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const rescheduled = appts.filter((a) => a.status === 'rescheduled');
  const st = await wkState();
  const busy = new Set(Object.values(st.assigned));
  const requests = REQUESTS.map((r) => ({ ...r, volunteerId: st.assigned[r.id] || null, status: st.assigned[r.id] ? 'assigned' : 'pending' }))
    .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || PRIO[a.priority] - PRIO[b.priority]);
  const volunteers = VOLUNTEERS.map((v) => ({ ...v, available: !busy.has(v.id) }));
  const attention = [];
  if (disrupted.length) attention.push({ level: 'high', text: `${disrupted.length} appointment(s) disrupted and awaiting reschedule` });
  for (const h of doctorsByHospital) if (h.doctors.every((d) => !d.available)) attention.push({ level: 'high', text: `${h.name}: no doctor available` });
  const crit = requests.filter((r) => r.status === 'pending' && r.priority === 'critical').length;
  if (crit) attention.push({ level: 'high', text: `${crit} critical request(s) have no volunteer` });
  if (!volunteers.some((v) => v.available) && requests.some((r) => r.status === 'pending')) attention.push({ level: 'medium', text: 'No volunteers free for pending requests' });
  return {
    hospitals: doctorsByHospital, disrupted, requests, volunteers, attention,
    counts: {
      doctorsAvailable: allDocs.filter((d) => d.available).length, doctorsTotal: allDocs.length,
      affected: disrupted.length, rescheduled: rescheduled.length,
      pendingRequests: requests.filter((r) => r.status === 'pending').length,
      volunteersAvailable: volunteers.filter((v) => v.available).length,
    },
  };
}

// Demo helpers: synthetic bookings so the admin screen has data, and a clean reset between runs.
export async function seedDemoAppointments(hospitalId, patientId) {
  const hosp = hospitalIndex.get(hospitalId) || hospitalId;
  const doc = getDoctorRoster(hospitalId)[0];
  const fake = ['Asha Pillai', 'Karan Bhosale', 'Divya Menon', 'Rafiq Sayyed'];
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const slots = [[1, '09:00'], [1, '11:00'], [2, '09:00'], [2, '15:00'], [3, '11:00']];
  const existing = await allAppts();
  let n = 0;
  for (let i = 0; i < slots.length; i++) {
    const [d, time] = slots[i];
    const date = day(d);
    if (takenAt(existing, doc.id, date, time)) continue;
    const real = i === 0 && patientId;
    const id = 'aseed' + Date.now() + i;
    await shared.put('appt:' + id, {
      id, hospitalId, hospitalName: hosp, patientId: real ? patientId : 'seed-p' + i,
      patientName: real ? ((await vaultGet(patientId))?.name || 'You') : fake[i % fake.length],
      doctorId: doc.id, doctorName: doc.name, specialty: doc.specialty, date, time, reason: 'Follow-up consultation', status: 'pending', seeded: true,
    });
    n++;
  }
  return { added: n, doctor: doc };
}

export async function resetPhase2Demo() {
  for (const r of await shared.list('doctor:')) await shared.del(r.key);
  for (const r of await shared.list('notif:')) await shared.del(r.key);
  await shared.del(WK);
  for (const a of await allAppts()) {
    if (a.seeded || a.rescheduledFrom) await shared.del('appt:' + a.id);
    else if (a.status === 'doctor_unavailable' || a.status === 'rescheduled') {
      const { disruptedAt, disruptReason, rescheduledTo, rescheduledAt, ...rest } = a;
      await shared.put('appt:' + a.id, { ...rest, status: 'pending' });
    }
  }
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


// ---------- Hospital accounts (shared store, key hosp:<email>). Demo-grade: hash is PBKDF2 but rows are readable with the anon key. ----------
const HSESS = 'medigo.hospital';
const hb64 = (a) => btoa(String.fromCharCode(...a));
const hun64 = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
async function hHash(pw, salt) {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, km, 256));
}
const hKey = (email) => 'hosp:' + String(email || '').trim().toLowerCase();
const hSame = (a, b) => a.length === b.length && a.reduce((d, x, i) => d | (x ^ b[i]), 0) === 0;
const putHospSession = (x) => { ls()?.setItem(HSESS, JSON.stringify(x)); return x; };

export const getHospitalSession = () => { try { return JSON.parse(ls()?.getItem(HSESS) || 'null'); } catch { return null; } };
export const logoutHospital = () => { ls()?.removeItem(HSESS); };

export async function registerHospital({ email, password, hospitalId, hospitalName }) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('Enter a valid work email.');
  if (!password || password.length < 8) throw new Error('Password must be at least 8 characters.');
  if (!hospitalId || !hospitalName) throw new Error('Choose your hospital.');
  if (await shared.get(hKey(e)).catch(() => null)) throw new Error('This email is already registered. Sign in instead.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await shared.put(hKey(e), { email: e, hospitalId, hospitalName, salt: hb64(salt), hash: hb64(await hHash(password, salt)), createdAt: Date.now() });
  return putHospSession({ email: e, hospitalId, hospitalName });
}

export async function loginHospital(email, password) {
  const row = await shared.get(hKey(email)).catch(() => null);
  const bad = new Error('Email or password is incorrect.');
  if (!row) throw bad;
  if (!hSame(await hHash(password || '', hun64(row.salt)), hun64(row.hash))) throw bad;
  return putHospSession({ email: row.email, hospitalId: row.hospitalId, hospitalName: row.hospitalName });
}

// Demo access for judges: no account row, bound to whichever hospital they pick.
export function startDemoHospital(hospitalId, hospitalName) {
  if (!hospitalId) throw new Error('Choose a hospital.');
  return putHospSession({ email: 'demo hospital', hospitalId, hospitalName, demo: true });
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

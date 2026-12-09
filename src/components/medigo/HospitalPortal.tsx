import { useCallback, useEffect, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import {
  getAppointmentsForHospital, getDoctorsStatus, getHospitalSession, getNearbyHospitals, getPatient, loginHospital, logoutHospital,
  markDoctorAvailable, markDoctorUnavailable, parseQrPayload, registerHospital, startDemoHospital, updatePatient,
} from '../../lib/api'
import { AppIcon, Brand, InstallButton, Label, Lockup, Notice, ThemeToggle, Panel, Spinner, STATUS, btnDark, btnGold, btnLine, fieldClass, fmtDate } from './kit'

type Session = { email: string; hospitalId: string; hospitalName: string; demo?: boolean }

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const show = (v: any) => (Array.isArray(v) ? v.join(', ') || 'None' : v && typeof v === 'object' ? Object.values(v).filter(Boolean).join(' · ') : String(v))
const storedLoc = () => { try { return JSON.parse(sessionStorage.getItem('medigo.loc') || 'null') || undefined } catch { return undefined } }

/* ---------------- Login / register ---------------- */
function HospitalAuth({ onDone }: { onDone: (s: Session) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [list, setList] = useState<any[] | null>(null)
  const [filter, setFilter] = useState('')
  const [f, setF] = useState({ email: '', password: '', confirm: '', hospitalId: '', demoId: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { getNearbyHospitals(storedLoc()).then(setList).catch(() => setList([])) }, [])
  const shown = (list || []).filter((h) => h.name.toLowerCase().includes(filter.trim().toLowerCase()))
  const nameOf = (id: string) => list?.find((h) => h.id === id)?.name || ''

  const run = async (fn: () => Promise<Session> | Session) => {
    setBusy(true); setErr('')
    try { onDone(await fn()) } catch (e: any) { setErr(e.message || 'Something went wrong.') } finally { setBusy(false) }
  }
  const submit = () => {
    if (mode === 'login') return run(() => loginHospital(f.email, f.password))
    if (f.password !== f.confirm) return setErr('Passwords do not match.')
    return run(() => registerHospital({ email: f.email, password: f.password, hospitalId: f.hospitalId, hospitalName: nameOf(f.hospitalId) }))
  }

  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#292824]">
      <header className="border-b border-[#e2dbd0] bg-white/95">
        <div className="mx-auto flex h-[70px] max-w-[1100px] items-center justify-between px-5 lg:px-8">
          <a href="/" className="flex items-center gap-2.5" aria-label="MediGo home">
            <Brand size={36} />
            <span className="hidden border-l border-[#ded7cc] pl-3 text-xs font-medium text-[#777168] sm:block">Hospital portal</span>
          </a>
          <div className="flex items-center gap-2"><InstallButton /><ThemeToggle /><a href="/" className="rounded-full border border-[#ded7cc] px-3 py-2 text-xs font-bold">Back to site</a></div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1000px] gap-6 px-5 py-10 lg:grid-cols-[1fr_1.05fr] lg:px-8 lg:py-16">
        <div className="self-center">
          <Lockup width={150} className="mb-6" />
          <Label>For healthcare providers</Label>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-[#2b2a26] sm:text-5xl">Run your appointments, <span className="italic text-[#a47628]">calmly</span>.</h1>
          <p className="mt-4 max-w-md leading-7 text-[#706c64]">See who is booked, mark a doctor unavailable when plans change, and add visit entries for patients who share their Health ID with consent.</p>
          <ul className="mt-6 space-y-3 text-sm text-[#514e48]">
            {['Live appointments for your hospital', 'One-tap doctor unavailability with patient notifications', 'Scan a patient QR and add a visit entry for approval'].map((t) => (
              <li key={t} className="flex items-center gap-2.5"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#eee4d2] text-[#9d722b]"><AppIcon name="check" className="h-3 w-3" /></span>{t}</li>
            ))}
          </ul>
        </div>

        <Panel className="p-6 sm:p-7">
          <div className="flex rounded-xl bg-[#f1ece4] p-1 text-sm font-semibold">
            {(['login', 'register'] as const).map((m) => (
              <button key={m} onClick={() => { setMode(m); setErr('') }} className={`flex-1 rounded-lg py-2 ${mode === m ? 'bg-white text-[#806024] shadow-sm' : 'text-[#777168]'}`}>{m === 'login' ? 'Sign in' : 'Register hospital'}</button>
            ))}
          </div>
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
            {mode === 'register' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#6f6960]">Your hospital</label>
                {!list ? <Spinner /> : (
                  <>
                    <input className={fieldClass} placeholder="Search hospital name" value={filter} onChange={(e) => setFilter(e.target.value)} />
                    <select className={fieldClass} value={f.hospitalId} onChange={(e) => setF({ ...f, hospitalId: e.target.value })}>
                      <option value="">Select your hospital</option>
                      {shown.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                  </>
                )}
              </div>
            )}
            <label className="block text-xs font-semibold text-[#6f6960]">Work email
              <input type="email" autoComplete="email" className={`${fieldClass} mt-1.5`} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold text-[#6f6960]">Password
              <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={`${fieldClass} mt-1.5`} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            </label>
            {mode === 'register' && (
              <label className="block text-xs font-semibold text-[#6f6960]">Confirm password
                <input type="password" autoComplete="new-password" className={`${fieldClass} mt-1.5`} value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
              </label>
            )}
            {err && <Notice tone="warn">{err}</Notice>}
            <button type="submit" disabled={busy || !f.email || !f.password || (mode === 'register' && !f.hospitalId)} className={`${btnDark} w-full py-3.5`}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create hospital account'}
            </button>
          </form>

          <div className="mt-6 space-y-3 border-t border-[#e7e1d7] pt-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#948d82]">Quick demo access</p>
            {!list ? <Spinner /> : (
              <div className="flex gap-2">
                <select className={fieldClass} value={f.demoId} onChange={(e) => setF({ ...f, demoId: e.target.value })}>
                  <option value="">Choose a hospital to explore</option>
                  {list.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
                <button disabled={!f.demoId || busy} className={btnGold} onClick={() => run(() => startDemoHospital(f.demoId, nameOf(f.demoId)))}>Enter</button>
              </div>
            )}
            <p className="text-xs leading-5 text-[#898279]">Demo access skips the password and opens the dashboard for the hospital you pick.</p>
          </div>
        </Panel>
      </main>
    </div>
  )
}

/* ---------------- Dashboard ---------------- */
function Scanner({ onScan }: { onScan: (t: string) => void }) {
  const [err, setErr] = useState('')
  useEffect(() => {
    const qr = new Html5Qrcode('qr-reader')
    let ok = false
    let done = false
    const started = qr
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, (text) => { if (!done) { done = true; onScan(text) } }, () => {})
      .then(() => { ok = true })
      .catch(() => setErr('Camera unavailable or permission denied. Paste the QR text below instead.'))
    return () => { started.then(() => ok && qr.stop().then(() => qr.clear())).catch(() => {}) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="space-y-2">
      <div id="qr-reader" className="overflow-hidden rounded-xl" />
      {err && <p className="text-sm text-[#855a4b]">{err}</p>}
    </div>
  )
}

function Tile({ label, value, sub, bad }: { label: string; value: string | number; sub?: string; bad?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${bad ? 'border-[#e3c9bd] bg-[#fbf3ef]' : 'border-[#e5ded3] bg-white'}`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#948d82]">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${bad ? 'text-[#8a4f3d]' : 'text-[#302e2a]'}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-[#8b857c]">{sub}</p>}
    </div>
  )
}

function HospitalDashboard({ s, onLogout }: { s: Session; onLogout: () => void }) {
  const [rows, setRows] = useState<any[] | null>(null)
  const [docs, setDocs] = useState<any[]>([])
  const [view, setView] = useState<'all' | 'today' | 'attention'>('all')
  const [err, setErr] = useState('')
  const [docMsg, setDocMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [raw, setRaw] = useState('')
  const [cam, setCam] = useState(false)
  const [scan, setScan] = useState<any>(null)
  const [scanErr, setScanErr] = useState('')
  const [msg, setMsg] = useState('')
  const [v, setV] = useState({ doctor: '', diagnosis: '' })

  const load = useCallback(async () => {
    try {
      const [r, d] = await Promise.all([getAppointmentsForHospital(s.hospitalId), getDoctorsStatus(s.hospitalId)])
      setRows(r); setDocs(d); setErr('')
    } catch (e: any) { setErr(e.message) }
  }, [s.hospitalId])
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [load])

  const flip = async (d: any) => {
    setBusy(true); setDocMsg('')
    try {
      if (d.available) { const r = await markDoctorUnavailable(d.id); setDocMsg(`${d.name} marked unavailable. ${r.count} appointment(s) affected; patients notified.`) }
      else { await markDoctorAvailable(d.id); setDocMsg(`${d.name} is available again.`) }
      await load()
    } catch (e: any) { setDocMsg(e.message) } finally { setBusy(false) }
  }
  const doScan = async (text = raw) => {
    setScanErr(''); setScan(null); setMsg('')
    try { setScan(await parseQrPayload(text)) } catch (e: any) { setScanErr(e.message) }
  }
  const onCamera = (text: string) => { setCam(false); setRaw(text); doScan(text) }
  const addVisit = async () => {
    setScanErr('')
    try {
      const p = await getPatient(scan.id)
      const entry = { id: 'v' + Date.now(), date: ymd(new Date()), hospital: s.hospitalName, ...v, status: 'pending' }
      await updatePatient(p.id, { visits: [entry, ...(p.visits || [])] })
      setMsg('Visit entry added. The patient must approve it.'); setV({ doctor: '', diagnosis: '' })
    } catch (e: any) { setScanErr(e.message) }
  }

  const today = ymd(new Date())
  const all = rows || []
  const active = all.filter((a) => a.status === 'pending' || a.status === 'confirmed')
  const disrupted = all.filter((a) => a.status === 'doctor_unavailable')
  const shownRows = view === 'today' ? all.filter((a) => a.date === today) : view === 'attention' ? disrupted : all
  const docsUp = docs.filter((d) => d.available).length

  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#292824]">
      <header className="sticky top-0 z-40 border-b border-[#e2dbd0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[70px] max-w-[1100px] items-center justify-between gap-3 px-5 lg:px-8">
          <a href="/" className="flex items-center gap-2.5" aria-label="MediGo home">
            <Brand size={36} />
            <span className="hidden border-l border-[#ded7cc] pl-3 text-xs font-medium text-[#777168] sm:block">Hospital portal</span>
          </a>
          <div className="flex items-center gap-3">
            <InstallButton />
            <ThemeToggle />
            <span className="hidden text-right sm:block"><span className="block text-xs font-bold">{s.hospitalName}</span><span className="block text-[10px] text-[#8b857c]">{s.email}</span></span>
            <button onClick={onLogout} className="rounded-full border border-[#ded7cc] px-3 py-2 text-xs font-bold">Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] space-y-5 px-5 pb-16 pt-8 lg:px-8 lg:pt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div><Label>Provider dashboard</Label><h1 className="mt-2 font-serif text-3xl text-[#2b2a26] sm:text-4xl">{s.hospitalName}</h1></div>
          {s.demo && <span className="w-fit rounded-full bg-[#f1e7d6] px-3 py-1.5 text-xs font-semibold text-[#806024]">Demo access</span>}
        </div>
        {err && <Notice tone="warn">{err}</Notice>}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Today" value={all.filter((a) => a.date === today && a.status !== 'rescheduled').length} sub="appointments" />
          <Tile label="Active bookings" value={active.length} />
          <Tile label="Need rescheduling" value={disrupted.length} bad={disrupted.length > 0} sub={disrupted.length ? 'patients notified' : 'all clear'} />
          <Tile label="Doctors available" value={`${docsUp}/${docs.length}`} bad={docs.length > 0 && docsUp < docs.length} />
        </div>

        {disrupted.length > 0 && (
          <Notice tone="warn"><b>{disrupted.length} appointment(s)</b> are waiting for the patient to choose a new slot. They update here automatically.</Notice>
        )}

        <Panel className="overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>Appointments</Label>
            <div className="flex gap-1.5">
              {([['all', 'All'], ['today', 'Today'], ['attention', 'Needs attention']] as const).map(([k, l]) => (
                <button key={k} onClick={() => setView(k)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${view === k ? 'bg-[#f1e7d6] text-[#806024]' : 'border border-[#ded7cc] text-[#68635b]'}`}>{l}</button>
              ))}
            </div>
          </div>
          {!rows ? <Spinner /> : !shownRows.length ? <p className="mt-4 text-sm text-[#898279]">Nothing to show here yet. New bookings appear within a few seconds.</p> : (
            <table className="mt-3 w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-[#898279]"><tr><th className="pb-2">Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>
                {shownRows.map((a) => (
                  <tr key={a.id} className="border-t border-[#eee9e0]">
                    <td className="py-2.5 font-medium">{a.patientName}</td>
                    <td className="text-[#777168]">{a.doctorName || '—'}</td>
                    <td>{fmtDate(a.date)}</td><td>{a.time}</td>
                    <td className="max-w-[160px] truncate text-[#777168]">{a.reason || '—'}</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${(STATUS[a.status] || STATUS.cancelled).cls}`}>{(STATUS[a.status] || STATUS.cancelled).label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel className="space-y-2">
          <Label>Doctors</Label>
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 border-t border-[#eee9e0] pt-2 text-sm">
              <div>
                <p className={d.available ? 'font-medium' : 'font-medium text-[#a8a196] line-through'}>{d.name} <span className="font-normal text-[#898279]">· {d.specialty}</span></p>
                <p className="text-xs text-[#898279]">{d.activeBookings} active booking(s)</p>
              </div>
              <button disabled={busy} onClick={() => flip(d)} className={d.available ? 'rounded-full border border-[#e3c9bd] bg-[#fbf3ef] px-3 py-1.5 text-xs font-bold text-[#855a4b] disabled:opacity-40' : btnLine}>
                {d.available ? 'Mark unavailable' : 'Mark available'}
              </button>
            </div>
          ))}
          {docMsg && <p className="pt-1 text-sm font-semibold text-[#806024]">{docMsg}</p>}
        </Panel>

        <Panel className="space-y-3">
          <Label>Scan patient QR</Label>
          <button className={btnLine} onClick={() => setCam(!cam)}>{cam ? 'Stop camera' : 'Scan with camera'}</button>
          {cam && <Scanner onScan={onCamera} />}
          <textarea className={fieldClass} rows={3} placeholder="Or paste the QR text (HID1:…)" value={raw} onChange={(e) => setRaw(e.target.value)} />
          <button className={btnDark} disabled={!raw} onClick={() => doScan()}>Read QR</button>
          {scanErr && <Notice tone="warn">{scanErr}</Notice>}
          {scan && (
            <div className="space-y-3">
              <dl className="space-y-1 rounded-xl bg-[#f8f5ef] p-3 text-sm">
                <dt className="font-mono text-xs text-[#898279]">ID {scan.id}</dt>
                {Object.entries(scan.data).map(([k, val]) => <dd key={k}><b>{k}:</b> {show(val)}</dd>)}
              </dl>
              <p className="font-semibold">Add visit entry</p>
              <input className={fieldClass} placeholder="Doctor" value={v.doctor} onChange={(e) => setV({ ...v, doctor: e.target.value })} />
              <input className={fieldClass} placeholder="Diagnosis / notes" value={v.diagnosis} onChange={(e) => setV({ ...v, diagnosis: e.target.value })} />
              <button className={btnGold} disabled={!v.doctor || !v.diagnosis} onClick={addVisit}>Add entry</button>
              {msg && <p className="text-sm font-semibold text-[#806024]">{msg}</p>}
            </div>
          )}
        </Panel>
      </main>
    </div>
  )
}

export default function HospitalPortal() {
  const [session, setSession] = useState<Session | null>(() => getHospitalSession())
  if (!session) return <HospitalAuth onDone={setSession} />
  return <HospitalDashboard s={session} onLogout={() => { logoutHospital(); setSession(null) }} />
}

import { useCallback, useEffect, useState } from 'react'
import {
  assignVolunteer, getCrisisOverview, getNearbyHospitals, getPatient, markDoctorAvailable, markDoctorUnavailable,
  resetPhase2Demo, seedDemoAppointments,
} from '../../lib/api'
import { AppIcon, Label, Notice, Panel, PortalShell, Spinner, btnDark, btnLine, fieldClass, fmtDate } from './kit'

const PRIO: Record<string, string> = {
  critical: 'bg-[#8a4f3d] text-white', high: 'bg-[#f6eddc] text-[#8c6424]', normal: 'bg-[#eeeae3] text-[#6f6a61]',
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

export default function AdminConsole() {
  const [o, setO] = useState<any>(null)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [pick, setPick] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    try {
      let loc: any
      try { loc = JSON.parse(sessionStorage.getItem('medigo.loc') || 'null') } catch { /* ignore */ }
      const hs = await getNearbyHospitals(loc || undefined).catch(() => [])
      setO(await getCrisisOverview(hs.slice(0, 4)))
    } catch (e: any) { setErr(e.message) }
  }, [])
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t) }, [load])

  const act = async (fn: () => Promise<any>, ok: string | ((r: any) => string)) => {
    setBusy(true); setErr(''); setMsg('')
    try { const r = await fn(); setMsg(typeof ok === 'function' ? ok(r) : ok); await load() } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }

  if (!o) return <PortalShell title="Wakanda Medical Response System" subtitle="Admin console">{err ? <Notice tone="warn">{err}</Notice> : <Spinner />}</PortalShell>
  const c = o.counts
  const first = o.hospitals[0]
  const critical = o.requests.some((r: any) => r.status === 'pending' && r.priority === 'critical')

  return (
    <PortalShell title="Wakanda Medical Response System" subtitle="Admin console">
      <p className="-mt-2 text-sm text-[#777168]">Doctors, disrupted appointments, assistance requests and volunteers in one view. Sample data; volunteer actions are simulated.</p>
      {err && <Notice tone="warn">{err}</Notice>}
      {msg && <Notice tone="ok">{msg}</Notice>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Doctors available" value={`${c.doctorsAvailable}/${c.doctorsTotal}`} bad={c.doctorsAvailable < c.doctorsTotal} />
        <Tile label="Affected appointments" value={c.affected} sub={`${c.rescheduled} rescheduled so far`} bad={c.affected > 0} />
        <Tile label="Pending requests" value={c.pendingRequests} bad={critical} />
        <Tile label="Volunteers free" value={`${c.volunteersAvailable}/${o.volunteers.length}`} />
      </div>

      <Panel className={o.attention.length ? 'border-[#e3c9bd] bg-[#fbf3ef]' : ''}>
        <div className="flex items-center gap-2"><AppIcon name="alert" className="h-5 w-5 text-[#8a4f3d]" /><h2 className="font-bold text-[#8a4f3d]">Needs administrative attention</h2></div>
        {!o.attention.length && <p className="mt-2 text-sm text-[#898279]">All clear.</p>}
        <ul className="mt-3 space-y-2">
          {o.attention.map((a: any, i: number) => (
            <li key={i} className={`rounded-xl px-3 py-2 text-sm font-semibold ${a.level === 'high' ? 'bg-[#8a4f3d] text-white' : 'bg-[#f6eddc] text-[#8c6424]'}`}>{a.text}</li>
          ))}
        </ul>
      </Panel>

      <Panel className="space-y-3">
        <Label>Demo controls</Label>
        <div className="flex flex-wrap gap-2">
          <button className={btnLine} disabled={busy || !first} onClick={() => act(async () => seedDemoAppointments(first.id, (await getPatient()).id), (r) => `Added ${r.added} sample bookings with ${r.doctor.name} at ${first.name}.`)}>Load sample bookings</button>
          <button className={btnLine} disabled={busy} onClick={() => act(resetPhase2Demo, 'Demo reset.')}>Reset demo</button>
        </div>
      </Panel>

      <Label>Healthcare professionals</Label>
      <div className="grid gap-3 md:grid-cols-2">
        {o.hospitals.map((h: any) => (
          <Panel key={h.id} className="space-y-2">
            <p className="font-bold">{h.name}</p>
            {h.doctors.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between gap-2 border-t border-[#eee9e0] pt-2 text-sm">
                <div>
                  <p className={d.available ? 'font-medium' : 'font-medium text-[#a8a196] line-through'}>{d.name} <span className="font-normal text-[#898279]">· {d.specialty}</span></p>
                  <p className="text-xs text-[#898279]">{d.activeBookings} active booking(s){!d.available && d.reason ? ` · ${d.reason}` : ''}</p>
                </div>
                {d.available
                  ? <button disabled={busy} className="rounded-full border border-[#e3c9bd] bg-[#fbf3ef] px-3 py-1.5 text-xs font-bold text-[#855a4b] disabled:opacity-40" onClick={() => act(() => markDoctorUnavailable(d.id), (r) => `${d.name} marked unavailable. ${r.count} appointment(s) affected.`)}>Mark unavailable</button>
                  : <button disabled={busy} className={btnLine} onClick={() => act(() => markDoctorAvailable(d.id), `${d.name} is available again.`)}>Mark available</button>}
              </div>
            ))}
          </Panel>
        ))}
      </div>

      <Label>Disrupted appointments ({o.disrupted.length})</Label>
      {!o.disrupted.length && <Panel className="text-sm text-[#898279]">No disrupted appointments.</Panel>}
      {o.disrupted.map((a: any) => (
        <Panel key={a.id} className="flex justify-between gap-3 border-[#e3c9bd] text-sm">
          <div><p className="font-bold">{a.patientName}</p><p className="text-[#777168]">{a.doctorName} · {a.hospitalName}</p><p className="text-xs text-[#999187]">{fmtDate(a.date)} · {a.time}</p></div>
          <span className="h-fit rounded-full bg-[#f2e7e2] px-2.5 py-1 text-[11px] font-bold text-[#855a4b]">Awaiting patient reschedule</span>
        </Panel>
      ))}

      <Label>Medical assistance requests</Label>
      {o.requests.map((r: any) => (
        <Panel key={r.id} className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <div><p className="font-bold">{r.kind} · {r.place}</p><p className="text-[#777168]">{r.detail}</p></div>
            <span className={`h-fit rounded-full px-2.5 py-1 text-[11px] font-bold ${PRIO[r.priority]}`}>{r.priority}</span>
          </div>
          {r.status === 'assigned' ? (
            <p className="font-semibold text-[#806024]">Assigned to {o.volunteers.find((v: any) => v.id === r.volunteerId)?.name}</p>
          ) : (
            <div className="flex gap-2">
              <select className={fieldClass} value={pick[r.id] || ''} onChange={(e) => setPick({ ...pick, [r.id]: e.target.value })}>
                <option value="">Assign volunteer…</option>
                {o.volunteers.filter((v: any) => v.available).map((v: any) => <option key={v.id} value={v.id}>{v.name} · {v.skill} · {v.area}</option>)}
              </select>
              <button className={btnDark} disabled={busy || !pick[r.id]} onClick={() => act(() => assignVolunteer(r.id, pick[r.id]), 'Volunteer assigned.')}>Assign</button>
            </div>
          )}
        </Panel>
      ))}

      <Label>Volunteers</Label>
      <Panel className="space-y-2 text-sm">
        {o.volunteers.map((v: any) => (
          <div key={v.id} className="flex justify-between border-t border-[#eee9e0] pt-2 first:border-0 first:pt-0">
            <span>{v.name} <span className="text-[#898279]">· {v.skill} · {v.area}</span></span>
            <span className={v.available ? 'font-semibold text-[#806024]' : 'text-[#8c6424]'}>{v.available ? 'Available' : 'On task'}</span>
          </div>
        ))}
      </Panel>
    </PortalShell>
  )
}

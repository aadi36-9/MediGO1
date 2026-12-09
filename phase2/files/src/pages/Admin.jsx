import { useCallback, useEffect, useState } from 'react';
import {
  assignVolunteer, getCrisisOverview, getNearbyHospitals, markDoctorAvailable, markDoctorUnavailable,
  getPatient, resetPhase2Demo, seedDemoAppointments,
} from '../lib/api';
import { Btn, Card, Empty, ErrorBox, Spinner } from '../components/ui';

const fmt = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const PRIO = { critical: 'bg-red-600 text-white', high: 'bg-amber-200 text-amber-900', normal: 'bg-slate-100 text-slate-700' };

const Tile = ({ label, value, sub, bad }) => (
  <div className={`rounded-2xl border p-3 ${bad ? 'border-red-300 bg-red-50' : 'border-teal-100 bg-white'}`}>
    <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`text-2xl font-bold ${bad ? 'text-red-700' : 'text-teal-800'}`}>{value}</p>
    {sub && <p className="text-xs text-slate-500">{sub}</p>}
  </div>
);

export default function Admin() {
  const [o, setO] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState({});

  const load = useCallback(async () => {
    try {
      const hs = await getNearbyHospitals().catch(() => []);
      setO(await getCrisisOverview(hs.slice(0, 4)));
    } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  const act = async (fn, okMsg) => {
    setBusy(true); setErr(null); setMsg(null);
    try { const r = await fn(); setMsg(typeof okMsg === 'function' ? okMsg(r) : okMsg); await load(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (!o) return err ? <ErrorBox message={err} onRetry={load} /> : <Spinner />;
  const c = o.counts;
  const first = o.hospitals[0];

  return (
    <>
      <div className="rounded-2xl bg-slate-900 p-4 text-white">
        <h1 className="text-lg font-bold">Wakanda Medical Response System</h1>
        <p className="text-sm text-slate-300">Doctors, disrupted appointments, assistance requests and volunteers in one view. Sample data; actions are simulated.</p>
      </div>

      {err && <ErrorBox message={err} />}
      {msg && <Card className="border-teal-300 bg-teal-50 text-teal-800">{msg}</Card>}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Tile label="Doctors available" value={`${c.doctorsAvailable}/${c.doctorsTotal}`} bad={c.doctorsAvailable < c.doctorsTotal} />
        <Tile label="Affected appointments" value={c.affected} sub={`${c.rescheduled} rescheduled so far`} bad={c.affected > 0} />
        <Tile label="Pending requests" value={c.pendingRequests} bad={o.requests.some((r) => r.status === 'pending' && r.priority === 'critical')} />
        <Tile label="Volunteers free" value={`${c.volunteersAvailable}/${o.volunteers.length}`} />
      </div>

      <Card className={o.attention.length ? 'border-red-300 bg-red-50' : ''}>
        <h2 className="font-semibold text-red-800">Needs administrative attention</h2>
        {!o.attention.length && <p className="text-sm text-slate-500">All clear.</p>}
        <ul className="mt-1 space-y-1">
          {o.attention.map((a, i) => (
            <li key={i} className={`rounded-lg px-2 py-1 text-sm ${a.level === 'high' ? 'bg-red-600 text-white' : 'bg-amber-200 text-amber-900'}`}>{a.text}</li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-semibold text-teal-700">Demo controls</h2>
        <div className="flex flex-wrap gap-2">
          <Btn variant="ghost" disabled={busy || !first} onClick={() => act(async () => seedDemoAppointments(first.id, (await getPatient()).id), (r) => `Added ${r.added} sample bookings with ${r.doctor.name} at ${first.name}.`)}>Load sample bookings</Btn>
          <Btn variant="ghost" disabled={busy} onClick={() => act(resetPhase2Demo, 'Demo reset.')}>Reset demo</Btn>
        </div>
      </Card>

      <h2 className="font-semibold text-teal-800">Healthcare professionals</h2>
      {o.hospitals.map((h) => (
        <Card key={h.id} className="space-y-2">
          <p className="font-medium">{h.name}</p>
          {h.doctors.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 border-t pt-2 text-sm">
              <div>
                <p className={d.available ? '' : 'text-slate-400 line-through'}>{d.name} <span className="text-slate-500">· {d.specialty}</span></p>
                <p className="text-xs text-slate-500">{d.activeBookings} active booking(s){!d.available && d.reason ? ` · ${d.reason}` : ''}</p>
              </div>
              {d.available
                ? <Btn variant="ghost" className="!bg-red-50 !text-red-700 !px-3 !py-1 text-sm" disabled={busy}
                    onClick={() => act(() => markDoctorUnavailable(d.id), (r) => `${d.name} marked unavailable. ${r.count} appointment(s) affected.`)}>Mark unavailable</Btn>
                : <Btn variant="ghost" className="!px-3 !py-1 text-sm" disabled={busy}
                    onClick={() => act(() => markDoctorAvailable(d.id), `${d.name} is available again.`)}>Mark available</Btn>}
            </div>
          ))}
        </Card>
      ))}

      <h2 className="font-semibold text-teal-800">Disrupted appointments ({o.disrupted.length})</h2>
      {!o.disrupted.length && <Empty>No disrupted appointments.</Empty>}
      {o.disrupted.map((a) => (
        <Card key={a.id} className="flex justify-between gap-2 border-red-200 text-sm">
          <div><p className="font-medium">{a.patientName}</p><p className="text-slate-600">{a.doctorName} · {a.hospitalName}</p><p className="text-slate-500">{fmt(a.date)} {a.time}</p></div>
          <span className="h-fit rounded-full bg-red-100 px-2 py-1 text-xs text-red-800">Awaiting patient reschedule</span>
        </Card>
      ))}

      <h2 className="font-semibold text-teal-800">Medical assistance requests</h2>
      {o.requests.map((r) => (
        <Card key={r.id} className="space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <div><p className="font-medium">{r.kind} · {r.place}</p><p className="text-slate-600">{r.detail}</p></div>
            <span className={`h-fit rounded-full px-2 py-1 text-xs ${PRIO[r.priority]}`}>{r.priority}</span>
          </div>
          {r.status === 'assigned'
            ? <p className="text-teal-700">Assigned to {o.volunteers.find((v) => v.id === r.volunteerId)?.name}</p>
            : (
              <div className="flex gap-2">
                <select className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1" value={pick[r.id] || ''} onChange={(e) => setPick({ ...pick, [r.id]: e.target.value })}>
                  <option value="">Assign volunteer…</option>
                  {o.volunteers.filter((v) => v.available).map((v) => <option key={v.id} value={v.id}>{v.name} · {v.skill} · {v.area}</option>)}
                </select>
                <Btn className="!px-3 !py-1" disabled={busy || !pick[r.id]} onClick={() => act(() => assignVolunteer(r.id, pick[r.id]), 'Volunteer assigned.')}>Assign</Btn>
              </div>
            )}
        </Card>
      ))}

      <h2 className="font-semibold text-teal-800">Volunteers</h2>
      <Card className="space-y-1 text-sm">
        {o.volunteers.map((v) => (
          <div key={v.id} className="flex justify-between border-t pt-1 first:border-0 first:pt-0">
            <span>{v.name} <span className="text-slate-500">· {v.skill} · {v.area}</span></span>
            <span className={v.available ? 'text-teal-700' : 'text-amber-700'}>{v.available ? 'Available' : 'On task'}</span>
          </div>
        ))}
      </Card>
    </>
  );
}

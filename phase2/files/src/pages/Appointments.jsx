import { useCallback, useEffect, useState } from 'react';
import { getAppointmentsForPatient, getNotifications, getPatient, getRescheduleOptions, markNotificationsRead, rescheduleAppointment } from '../lib/api';
import { Btn, Card, Empty, ErrorBox, Spinner } from '../components/ui';

const fmt = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const LABEL = { pending: 'Booked', confirmed: 'Confirmed', doctor_unavailable: 'Doctor unavailable', rescheduled: 'Rescheduled', cancelled: 'Cancelled' };
const TONE = {
  pending: 'bg-teal-100 text-teal-800', confirmed: 'bg-teal-100 text-teal-800', doctor_unavailable: 'bg-red-100 text-red-800',
  rescheduled: 'bg-slate-100 text-slate-600', cancelled: 'bg-slate-100 text-slate-600',
};

function Picker({ appt, onDone, onError }) {
  const [opts, setOpts] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { getRescheduleOptions(appt.id).then(setOpts).catch((e) => onError(e.message)); }, [appt.id]); // eslint-disable-line
  const pick = async (o) => {
    setBusy(true);
    try { await rescheduleAppointment(appt.id, o); onDone(); } catch (e) { onError(e.message); onDone(); } finally { setBusy(false); }
  };
  if (!opts) return <Spinner />;
  if (!opts.length) return <p className="text-sm text-red-700">No other doctor or slot is free in the next 3 days at this hospital. Contact the hospital.</p>;
  const byDoc = opts.reduce((m, o) => ((m[o.doctorId] ||= { o, list: [] }).list.push(o), m), {});
  return (
    <div className="space-y-3">
      {Object.values(byDoc).map(({ o, list }) => (
        <div key={o.doctorId}>
          <p className="text-sm font-medium">{o.doctorName} <span className="text-slate-500">· {o.specialty}</span></p>
          <div className="mt-1 flex flex-wrap gap-2">
            {list.slice(0, 8).map((x) => (
              <Btn key={x.date + x.time} variant="ghost" className="!px-3 !py-1 text-sm" disabled={busy} onClick={() => pick(x)}>
                {fmt(x.date)} {x.time}
              </Btn>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Appointments() {
  const [d, setD] = useState({ loading: true, error: null, appts: [], notifs: [] });
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState(null);

  const load = useCallback(async () => {
    try {
      const p = await getPatient();
      const [appts, notifs] = await Promise.all([getAppointmentsForPatient(p.id), getNotifications(p.id)]);
      setD({ loading: false, error: null, appts, notifs, pid: p.id });
    } catch (e) { setD((x) => ({ ...x, loading: false, error: e.message })); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  if (d.loading) return <Spinner />;
  if (d.error) return <ErrorBox message={d.error} onRetry={load} />;

  const live = d.appts.filter((a) => a.status !== 'rescheduled');
  const history = d.appts.filter((a) => a.status === 'rescheduled');
  const unread = d.notifs.filter((n) => !n.read);

  return (
    <>
      <h1 className="text-lg font-semibold text-teal-800">My appointments</h1>
      {err && <ErrorBox message={err} />}
      {!!d.notifs.length && (
        <Card className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-teal-700">Notifications {unread.length > 0 && <span className="ml-1 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">{unread.length}</span>}</h2>
            {unread.length > 0 && <button className="text-sm text-teal-700 underline" onClick={async () => { await markNotificationsRead(d.pid); load(); }}>Mark read</button>}
          </div>
          {d.notifs.slice(0, 5).map((n) => (
            <p key={n.id} className={`rounded-xl p-2 text-sm ${n.type === 'doctor_unavailable' ? 'bg-red-50 text-red-800' : 'bg-teal-50 text-teal-800'} ${n.read ? 'opacity-60' : ''}`}>{n.message}</p>
          ))}
        </Card>
      )}
      {!live.length && <Empty>No appointments yet. Book one from the Book tab.</Empty>}
      {live.map((a) => (
        <Card key={a.id} className={`space-y-2 ${a.status === 'doctor_unavailable' ? 'border-red-300 bg-red-50' : ''}`}>
          <div className="flex justify-between gap-2">
            <div>
              <p className="font-medium">{a.hospitalName}</p>
              <p className="text-sm text-slate-600">{a.doctorName || 'Doctor to be assigned'}{a.specialty ? ` · ${a.specialty}` : ''}</p>
              <p className="text-sm text-slate-600">{fmt(a.date)} at {a.time} · {a.ref}</p>
              {a.rescheduledFrom && <p className="text-xs text-teal-700">Rescheduled booking</p>}
            </div>
            <span className={`h-fit whitespace-nowrap rounded-full px-2 py-1 text-xs ${TONE[a.status] || TONE.cancelled}`}>{LABEL[a.status] || a.status}</span>
          </div>
          {a.status === 'doctor_unavailable' && (
            <div className="space-y-2">
              <p className="text-sm text-red-800">Your doctor is unavailable. Choose another doctor or slot.</p>
              {open === a.id
                ? <Picker appt={a} onError={setErr} onDone={() => { setOpen(null); load(); }} />
                : <Btn onClick={() => { setErr(null); setOpen(a.id); }}>Choose new slot</Btn>}
            </div>
          )}
        </Card>
      ))}
      {!!history.length && (
        <Card className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-500">Replaced bookings (no longer active)</h2>
          {history.map((a) => <p key={a.id} className="text-sm text-slate-500 line-through">{a.doctorName} · {fmt(a.date)} {a.time} · {a.ref}</p>)}
        </Card>
      )}
    </>
  );
}

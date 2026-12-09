import { useState } from 'react';
import { getDoctorsStatus, markDoctorAvailable, markDoctorUnavailable } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Btn, Card } from './ui';

// Provider-side control: mark a doctor unavailable, see how many bookings that disrupts.
export default function DoctorPanel({ hospitalId, onChange }) {
  const s = useAsync(() => getDoctorsStatus(hospitalId), [hospitalId]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn, text) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); setMsg(text(r)); s.reload(); onChange?.(); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <Card className="space-y-2">
      <h2 className="font-semibold text-teal-700">Doctors</h2>
      <Async state={s}>
        {(docs) => docs.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-2 border-t pt-2 text-sm">
            <div>
              <p className={d.available ? '' : 'text-slate-400 line-through'}>{d.name} <span className="text-slate-500">· {d.specialty}</span></p>
              <p className="text-xs text-slate-500">{d.activeBookings} active booking(s)</p>
            </div>
            {d.available
              ? <Btn variant="ghost" className="!bg-red-50 !text-red-700 !px-3 !py-1 text-sm" disabled={busy}
                  onClick={() => run(() => markDoctorUnavailable(d.id), (r) => `${d.name} marked unavailable. ${r.count} appointment(s) affected; patients notified.`)}>Mark unavailable</Btn>
              : <Btn variant="ghost" className="!px-3 !py-1 text-sm" disabled={busy}
                  onClick={() => run(() => markDoctorAvailable(d.id), () => `${d.name} is available again.`)}>Mark available</Btn>}
          </div>
        ))}
      </Async>
      {msg && <p className="text-sm text-teal-700">{msg}</p>}
    </Card>
  );
}

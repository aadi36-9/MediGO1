import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { bookAppointment, getNearbyHospitals, getPatient } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Btn, Card, ErrorBox, input } from '../components/ui';

const readLoc = () => { try { return JSON.parse(sessionStorage.getItem('medigo.loc')) || undefined; } catch { return undefined; } };

export default function Book() {
  const [sp] = useSearchParams();
  const s = useAsync(() => getNearbyHospitals(readLoc()));
  const [f, setF] = useState({ hospitalId: sp.get('hospital') || '', date: '', time: '', reason: '' });
  const [st, setSt] = useState({ busy: false, err: null, done: null });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setSt({ busy: true, err: null, done: null });
    try {
      const p = await getPatient();
      setSt({ busy: false, err: null, done: await bookAppointment({ ...f, patientId: p.id }) });
    } catch (e) { setSt({ busy: false, err: e.message, done: null }); }
  };

  if (st.done) return <Card className="text-center"><p className="text-lg font-semibold text-teal-700">Request sent ✓</p>
    <p className="text-sm text-slate-600">Reference {st.done.ref} · {st.done.date} at {st.done.time}</p></Card>;

  return (
    <Async state={s}>
      {(hospitals) => (
        <Card className="space-y-3">
          <h1 className="text-lg font-semibold text-teal-800">Book appointment</h1>
          <select className={input} value={f.hospitalId} onChange={set('hospitalId')}>
            <option value="">Select hospital</option>
            {hospitals.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.distanceKm} km)</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input className={input} type="date" value={f.date} onChange={set('date')} />
            <input className={input} type="time" value={f.time} onChange={set('time')} />
          </div>
          <textarea className={input} rows={2} placeholder="Reason for visit" value={f.reason} onChange={set('reason')} />
          {st.err && <ErrorBox message={st.err} />}
          <Btn disabled={!f.hospitalId || !f.date || !f.time || st.busy} onClick={submit}>{st.busy ? 'Booking…' : 'Request appointment'}</Btn>
        </Card>
      )}
    </Async>
  );
}

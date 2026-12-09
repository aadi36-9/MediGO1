import { useEffect, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { getAppointmentsForHospital, getNearbyHospitals, getPatient, parseQrPayload, updatePatient } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Btn, Card, Empty, ErrorBox, input } from '../components/ui';
import DoctorPanel from '../components/DoctorPanel';

const show = (v) => (Array.isArray(v) ? v.join(', ') || 'None' : typeof v === 'object' ? Object.values(v).join(' · ') : String(v));

function Scanner({ onScan }) {
  const [err, setErr] = useState(null);
  useEffect(() => {
    const qr = new Html5Qrcode('qr-reader');
    let ok = false;
    let done = false;
    const started = qr
      .start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 },
        (text) => { if (!done) { done = true; onScan(text); } }, () => {})
      .then(() => { ok = true; })
      .catch(() => setErr('Camera unavailable or permission denied. Paste the QR text below instead.'));
    return () => { started.then(() => ok && qr.stop().then(() => qr.clear())).catch(() => {}); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="space-y-2">
      <div id="qr-reader" className="overflow-hidden rounded-xl" />
      {err && <p className="text-sm text-red-700">{err}</p>}
    </div>
  );
}

function Hospital({ h }) {
  const s = useAsync(() => getAppointmentsForHospital(h.id), [h.id]);
  const [raw, setRaw] = useState('');
  const [cam, setCam] = useState(false);
  const [scan, setScan] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [v, setV] = useState({ doctor: '', diagnosis: '' });

  const doScan = async (text = raw) => {
    setErr(null); setScan(null); setMsg(null);
    try { setScan(await parseQrPayload(text)); } catch (e) { setErr(e.message); }
  };
  const onCamera = (text) => { setCam(false); setRaw(text); doScan(text); };
  const addVisit = async () => {
    setErr(null);
    try {
      const p = await getPatient(scan.id);
      const entry = { id: 'v' + Date.now(), date: new Date().toISOString().slice(0, 10), hospital: h.name, ...v, status: 'pending' };
      await updatePatient(p.id, { visits: [entry, ...p.visits] });
      setMsg('Visit entry added. The patient must approve it.'); setV({ doctor: '', diagnosis: '' });
    } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <Async state={s}>
        {(rows) => !rows.length ? <Empty>No appointments scheduled.</Empty> : (
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500"><tr><th>Patient</th><th>Date</th><th>Time</th><th>Reason</th><th>Status</th></tr></thead>
              <tbody>{rows.map((a) => (
                <tr key={a.id} className="border-t"><td className="py-2">{a.patientName}</td><td>{a.date}</td><td>{a.time}</td><td>{a.reason}</td><td>{a.status}</td></tr>
              ))}</tbody>
            </table>
          </Card>
        )}
      </Async>
      <DoctorPanel hospitalId={h.id} onChange={s.reload} />
      <Card className="space-y-3">
        <h2 className="font-semibold text-teal-700">Scan patient QR</h2>
        <Btn variant="ghost" onClick={() => setCam(!cam)}>{cam ? 'Stop camera' : 'Scan with camera'}</Btn>
        {cam && <Scanner onScan={onCamera} />}
        <textarea className={input} rows={3} placeholder="Or paste the QR text (HID1:…)" value={raw} onChange={(e) => setRaw(e.target.value)} />
        <Btn disabled={!raw} onClick={() => doScan()}>Read QR</Btn>
        {err && <ErrorBox message={err} />}
        {scan && (
          <div className="space-y-3">
            <dl className="rounded-xl bg-teal-50 p-3 text-sm">
              <dt className="font-mono">ID {scan.id}</dt>
              {Object.entries(scan.data).map(([k, val]) => <dd key={k}><b>{k}:</b> {show(val)}</dd>)}
            </dl>
            <h3 className="font-medium">Add visit entry</h3>
            <input className={input} placeholder="Doctor" value={v.doctor} onChange={(e) => setV({ ...v, doctor: e.target.value })} />
            <input className={input} placeholder="Diagnosis / notes" value={v.diagnosis} onChange={(e) => setV({ ...v, diagnosis: e.target.value })} />
            <Btn disabled={!v.doctor || !v.diagnosis} onClick={addVisit}>Add entry</Btn>
            {msg && <p className="text-sm text-teal-700">{msg}</p>}
          </div>
        )}
      </Card>
    </>
  );
}

export default function Dashboard() {
  const hs = useAsync(() => getNearbyHospitals());
  const [hid, setHid] = useState('');
  return (
    <>
      <h1 className="text-lg font-semibold text-teal-800">Hospital dashboard</h1>
      <Async state={hs}>
        {(list) => !list.length ? <Empty>No hospitals available.</Empty> : (
          <>
            <label className="block text-sm">I am this hospital
              <select className={`${input} mt-1`} value={hid} onChange={(e) => setHid(e.target.value)}>
                <option value="">Select your hospital</option>
                {list.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </label>
            {hid ? <Hospital key={hid} h={list.find((h) => h.id === hid)} /> : <Empty>Choose your hospital to see appointments and scan patients.</Empty>}
          </>
        )}
      </Async>
    </>
  );
}

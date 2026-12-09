import { useState } from 'react';
import { getPatient, updatePatient, addReportImage } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Btn, Card, Empty, ErrorBox } from '../components/ui';

const badge = { pending: 'bg-amber-100 text-amber-800', approved: 'bg-teal-100 text-teal-800', rejected: 'bg-red-100 text-red-800' };

export default function Records() {
  const s = useAsync(() => getPatient());
  const [err, setErr] = useState(null);
  const run = async (fn) => { setErr(null); try { await fn(); s.reload(); } catch (e) { setErr(e.message); } };

  const decide = (p, vid, status) =>
    run(() => updatePatient(p.id, { visits: p.visits.map((v) => (v.id === vid ? { ...v, status } : v)) }));
  const upload = (p, files) =>
    run(async () => { for (const f of files) await addReportImage(p.id, f); });

  return (
    <Async state={s}>
      {(p) => (
        <>
          {err && <ErrorBox message={err} />}
          <h1 className="text-lg font-semibold text-teal-800">Visit entries</h1>
          {!p.visits.length && <Empty>No visits yet. Hospitals will add entries here for your approval.</Empty>}
          {p.visits.map((v) => (
            <Card key={v.id} className="space-y-2">
              <div className="flex justify-between">
                <div><p className="font-medium">{v.diagnosis}</p><p className="text-sm text-slate-500">{v.hospital} · {v.doctor} · {v.date}</p></div>
                <span className={`h-fit rounded-full px-2 py-1 text-xs ${badge[v.status]}`}>{v.status}</span>
              </div>
              {v.status === 'pending' && (
                <div className="flex gap-2">
                  <Btn onClick={() => decide(p, v.id, 'approved')}>Approve</Btn>
                  <Btn variant="ghost" onClick={() => decide(p, v.id, 'rejected')}>Reject</Btn>
                </div>
              )}
            </Card>
          ))}
          <Card className="space-y-3">
            <h2 className="font-semibold text-teal-700">Report photos ({p.reports.length}/5)</h2>
            {!p.reports.length && <p className="text-sm text-slate-500">No photos uploaded.</p>}
            <div className="grid grid-cols-3 gap-2">
              {p.reports.map((r) => <img key={r.id} src={r.url} alt={r.name} className="aspect-square rounded-xl object-cover" />)}
            </div>
            <input type="file" accept="image/*" multiple disabled={p.reports.length >= 5} className="text-sm"
              onChange={(e) => { upload(p, [...e.target.files]); e.target.value = ''; }} />
          </Card>
        </>
      )}
    </Async>
  );
}

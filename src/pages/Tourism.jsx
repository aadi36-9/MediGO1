import { useState } from 'react';
import { PROCEDURES, buildTravelLinks } from '../lib/api';
import { Card, input } from '../components/ui';

const DESTS = ['Apollo Hospitals, Chennai', 'Medanta, Gurugram', 'Narayana Health, Bengaluru', 'Tata Memorial, Mumbai'];
const linkCls = 'block rounded-xl bg-teal-600 px-4 py-2 text-center text-white hover:bg-teal-700';

export default function Tourism() {
  const [f, setF] = useState({ procedure: PROCEDURES[0], origin: '', destination: DESTS[0], date: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ready = f.origin.trim() && f.date;
  const links = ready ? buildTravelLinks(f) : null;

  return (
    <>
      <Card className="space-y-3">
        <h1 className="text-lg font-semibold text-teal-800">Medical tourism planner</h1>
        <select className={input} value={f.procedure} onChange={set('procedure')}>{PROCEDURES.map((p) => <option key={p}>{p}</option>)}</select>
        <input className={input} placeholder="Travelling from (city)" value={f.origin} onChange={set('origin')} />
        <select className={input} value={f.destination} onChange={set('destination')}>{DESTS.map((d) => <option key={d}>{d}</option>)}</select>
        <input className={input} type="date" value={f.date} onChange={set('date')} />
      </Card>
      {!links ? (
        <Card className="text-center text-slate-500">Enter origin and date to plan your trip.</Card>
      ) : (
        <Card className="space-y-3">
          <p className="text-center">Suggested stay: <b className="text-teal-700">{links.stayDays} days</b></p>
          <a className={linkCls} href={links.flights} target="_blank" rel="noreferrer">Search flights</a>
          <a className={linkCls} href={links.hotels} target="_blank" rel="noreferrer">Search hotels near hospital</a>
          <a className={linkCls} href={links.booking} target="_blank" rel="noreferrer">Compare on Booking</a>
          <p className="text-xs text-slate-500">Stay estimates are indicative. Confirm with the hospital.</p>
        </Card>
      )}
    </>
  );
}

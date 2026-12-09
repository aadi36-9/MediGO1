import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPatient } from '../lib/api';
import { Card, Btn, ErrorBox, input } from '../components/ui';

const BG = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const STEPS = ['Basics', 'Blood group', 'Allergies', 'Conditions', 'Medications', 'Emergency contact'];
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const phoneOk = (v) => /^\d{10}$/.test(v);

export default function Register() {
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [f, setF] = useState({ name: '', dob: '', sex: 'Female', phone: '', bloodGroup: '', allergies: '', conditions: '',
    medications: '', ecName: '', ecPhone: '', ecRelation: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const area = (k, ph) => <textarea rows={3} className={input} placeholder={ph} value={f[k]} onChange={set(k)} />;

  const valid = [f.name && phoneOk(f.phone), f.bloodGroup, true, true, true, f.ecName && phoneOk(f.ecPhone)][i];
  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      await createPatient({
        name: f.name, dob: f.dob, sex: f.sex, phone: f.phone, bloodGroup: f.bloodGroup,
        allergies: list(f.allergies), conditions: list(f.conditions), medications: list(f.medications),
        emergencyContact: { name: f.ecName, phone: f.ecPhone, relation: f.ecRelation },
      });
      nav('/card');
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  const bodies = [
    <div className="space-y-3">
      <input className={input} placeholder="Full name" value={f.name} onChange={set('name')} />
      <input className={input} type="date" value={f.dob} onChange={set('dob')} />
      <select className={input} value={f.sex} onChange={set('sex')}><option>Female</option><option>Male</option><option>Other</option></select>
      <input className={input} inputMode="numeric" placeholder="10-digit mobile" maxLength={10} value={f.phone} onChange={set('phone')} />
    </div>,
    <div className="grid grid-cols-4 gap-2">
      {BG.map((b) => (
        <button key={b} onClick={() => setF({ ...f, bloodGroup: b })}
          className={`rounded-xl border py-3 font-semibold ${f.bloodGroup === b ? 'bg-teal-600 text-white' : 'bg-white'}`}>{b}</button>
      ))}
    </div>,
    area('allergies', 'Comma separated, e.g. Penicillin, Peanuts (leave empty if none)'),
    area('conditions', 'Comma separated, e.g. Asthma, Hypertension'),
    area('medications', 'Comma separated, e.g. Metformin 500mg'),
    <div className="space-y-3">
      <input className={input} placeholder="Contact name" value={f.ecName} onChange={set('ecName')} />
      <input className={input} inputMode="numeric" placeholder="10-digit mobile" maxLength={10} value={f.ecPhone} onChange={set('ecPhone')} />
      <input className={input} placeholder="Relation" value={f.ecRelation} onChange={set('ecRelation')} />
    </div>,
  ];

  return (
    <Card className="space-y-4">
      <div className="h-2 overflow-hidden rounded-full bg-teal-100">
        <div className="h-full bg-teal-600 transition-all" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} />
      </div>
      <h1 className="text-lg font-semibold text-teal-800">Step {i + 1} of {STEPS.length}: {STEPS[i]}</h1>
      {bodies[i]}
      {err && <ErrorBox message={err} />}
      <div className="flex justify-between">
        <Btn variant="ghost" disabled={i === 0 || busy} onClick={() => setI(i - 1)}>Back</Btn>
        {i < STEPS.length - 1
          ? <Btn disabled={!valid} onClick={() => setI(i + 1)}>Next</Btn>
          : <Btn disabled={!valid || busy} onClick={submit}>{busy ? 'Creating…' : 'Create HealthID'}</Btn>}
      </div>
    </Card>
  );
}

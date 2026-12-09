import { Link } from 'react-router-dom';
import { Card, Btn } from '../components/ui';

const features = [
  ['One 12-digit ID', 'A single health ID you own, valid at any hospital.'],
  ['You control sharing', 'Pick fields and an expiry. Revoke by letting it lapse.'],
  ['Emergency ready', 'Blood group, allergies and contacts one scan away.'],
];

export default function Landing() {
  return (
    <>
      <Card className="space-y-3 bg-teal-50 text-center">
        <h1 className="text-2xl font-bold text-teal-800">Your health record. Your ID. Your consent.</h1>
        <p className="text-slate-600">A patient-owned health ID for India.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/register"><Btn>Create my HealthID</Btn></Link>
          <Link to="/card"><Btn variant="ghost">View demo card</Btn></Link>
          <Link to="/restore"><Btn variant="ghost">Restore my record</Btn></Link>
        </div>
      </Card>
      {features.map(([t, d]) => (
        <Card key={t}><h2 className="font-semibold text-teal-700">{t}</h2><p className="text-sm text-slate-600">{d}</p></Card>
      ))}
    </>
  );
}

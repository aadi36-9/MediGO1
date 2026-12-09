import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getPatient, getQrPayload } from '../lib/api';
import { Btn, Card, ErrorBox, Spinner } from '../components/ui';

const OPTS = [['name', 'Name'], ['bloodGroup', 'Blood group'], ['allergies', 'Allergies'], ['conditions', 'Conditions'],
  ['medications', 'Medications'], ['emergencyContact', 'Emergency contact'], ['visits', 'Visit history']];
const EXP = [[1, '1 hour'], [24, '24 hours'], [168, '7 days']];

export default function Share() {
  const [sel, setSel] = useState(['name', 'bloodGroup', 'allergies']);
  const [hours, setHours] = useState(24);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState({ busy: false, err: null, qr: null });
  const tooMuch = state.err?.includes('Too much data');
  const toggle = (k) => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);

  const generate = async () => {
    setState({ busy: true, err: null, qr: null });
    try {
      const p = await getPatient();
      setState({ busy: false, err: null, qr: await getQrPayload(p.id, { fields: sel, expiryHours: hours }) });
    } catch (e) { setState({ busy: false, err: e.message, qr: null }); }
  };

  return (
    <Card className="space-y-4">
      <h1 className="text-lg font-semibold text-teal-800">Share my records</h1>
      <div className="grid grid-cols-2 gap-2">
        {OPTS.map(([k, l]) => (
          <label key={k} className="flex items-center gap-2 rounded-xl bg-teal-50 p-2 text-sm">
            <input type="checkbox" className="accent-teal-600" checked={sel.includes(k)} onChange={() => toggle(k)} />{l}
          </label>
        ))}
      </div>
      <label className="block text-sm">Link expires in
        <select className="mt-1 w-full rounded-xl border p-2" value={hours} onChange={(e) => setHours(+e.target.value)}>
          {EXP.map(([h, l]) => <option key={h} value={h}>{l}</option>)}
        </select>
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1 accent-teal-600" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        I consent to share the selected fields with whoever scans this QR until it expires.
      </label>
      <Btn disabled={!consent || !sel.length || state.busy} onClick={generate}>Generate QR</Btn>
      {state.busy && <Spinner />}
      {state.err && (
        <>
          <ErrorBox message={state.err} onRetry={tooMuch ? undefined : generate} />
          {tooMuch && (
            <p className="text-sm text-amber-700">
              {sel.includes('visits') ? 'Try unticking “Visit history”, then generate again.' : 'Try unticking a few fields, then generate again.'}
            </p>
          )}
        </>
      )}
      {state.qr && <div className="flex justify-center rounded-2xl border p-3"><QRCodeSVG value={state.qr} size={200} /></div>}
    </Card>
  );
}

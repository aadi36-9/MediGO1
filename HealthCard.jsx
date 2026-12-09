import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { backupVault, generateRecoveryCode, getPatient, getQrPayload } from '../lib/api';
import useAsync from '../lib/useAsync';
import { Async, Btn, Card, ErrorBox, Spinner } from '../components/ui';

const FIELDS = ['name', 'bloodGroup', 'allergies', 'conditions', 'medications', 'emergencyContact'];
const fmt = (id) => id.replace(/(\d{4})(?=\d)/g, '$1 ');
const none = (a) => (a.length ? a.join(', ') : 'None reported');

function Backup({ pid }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(null);
  const [saved, setSaved] = useState(false);
  const [copy, setCopy] = useState('idle'); // idle | ok | fail
  const [st, setSt] = useState({ busy: false, err: null, ok: false });

  const start = async () => {
    setOpen(true); setSt({ busy: false, err: null, ok: false });
    if (code) return; // generate only once
    try { setCode(await generateRecoveryCode()); }
    catch (e) { setOpen(false); setSt({ busy: false, err: e.message, ok: false }); }
  };
  const doCopy = async () => {
    try { await navigator.clipboard.writeText(code); setCopy('ok'); } catch { setCopy('fail'); }
  };
  const run = async () => {
    setSt({ busy: true, err: null, ok: false });
    try { await backupVault(pid, code); setSt({ busy: false, err: null, ok: true }); }
    catch (e) { setSt({ busy: false, err: e.message, ok: false }); }
  };

  if (!open) {
    return (
      <>
        <Btn variant="ghost" className="w-full" onClick={start}>Back up my record</Btn>
        {st.err && <ErrorBox message={st.err} onRetry={start} />}
      </>
    );
  }
  if (!code) return <Spinner />;
  return (
    <Card className="space-y-3">
      <p className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800">Write this down. We cannot recover it.</p>
      <p className="select-all break-all rounded-xl bg-teal-50 p-4 text-center font-mono text-3xl font-bold tracking-widest text-teal-800">{code}</p>
      <div className="flex items-center gap-3">
        <Btn variant="ghost" onClick={doCopy}>Copy</Btn>
        {copy === 'ok' && <span className="text-sm text-teal-700">Copied ✓</span>}
        {copy === 'fail' && <span className="text-sm text-red-700">Copy failed. Select the code and copy it manually.</span>}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-teal-600" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        I saved it
      </label>
      <Btn disabled={!saved || st.busy || st.ok} onClick={run}>{st.busy ? 'Backing up…' : 'Back up now'}</Btn>
      {st.ok && <p className="text-sm font-medium text-teal-700">Backup complete ✓ You can restore this record with your Health ID and this code.</p>}
      {st.err && <ErrorBox message={st.err} onRetry={run} />}
    </Card>
  );
}

export default function HealthCard() {
  const s = useAsync(async () => {
    const p = await getPatient();
    return { p, qr: await getQrPayload(p.id, { fields: FIELDS, expiryHours: 24 * 365 }) };
  });
  return (
    <Async state={s}>
      {({ p, qr }) => (
        <>
          <Card className="bg-gradient-to-br from-teal-600 to-teal-500 text-white">
            <p className="text-xs uppercase tracking-widest opacity-80">HealthID</p>
            <h1 className="text-2xl font-bold">{p.name}</h1>
            <p className="mt-1 font-mono text-xl tracking-wider">{fmt(p.id)}</p>
            <div className="mt-4 flex justify-center rounded-2xl bg-white p-3"><QRCodeSVG value={qr} size={180} /></div>
          </Card>
          <Card className="space-y-2">
            <h2 className="font-semibold text-teal-700">Emergency summary</h2>
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-slate-500">Blood group</dt><dd className="col-span-2 font-bold text-red-600">{p.bloodGroup}</dd>
              <dt className="text-slate-500">Allergies</dt><dd className="col-span-2">{none(p.allergies)}</dd>
              <dt className="text-slate-500">Conditions</dt><dd className="col-span-2">{none(p.conditions)}</dd>
              <dt className="text-slate-500">Medications</dt><dd className="col-span-2">{none(p.medications)}</dd>
              <dt className="text-slate-500">Emergency contact</dt>
              <dd className="col-span-2">{p.emergencyContact.name} ({p.emergencyContact.relation}) · <a className="text-teal-700 underline" href={`tel:${p.emergencyContact.phone}`}>{p.emergencyContact.phone}</a></dd>
            </dl>
          </Card>
          <Backup pid={p.id} />
        </>
      )}
    </Async>
  );
}

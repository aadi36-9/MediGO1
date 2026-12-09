import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { restoreVault } from '../lib/api';
import { Btn, Card, ErrorBox, input } from '../components/ui';

export default function Restore() {
  const nav = useNavigate();
  const [id, setId] = useState('');
  const [code, setCode] = useState('');
  const [st, setSt] = useState({ busy: false, err: null });
  const cleanId = id.replace(/\D/g, '');
  const ok = cleanId.length === 12 && code.trim();

  const submit = async (e) => {
    e.preventDefault();
    setSt({ busy: true, err: null });
    try { await restoreVault(cleanId, code.trim()); nav('/card'); }
    catch (err) { setSt({ busy: false, err: err.message }); }
  };

  return (
    <Card>
      <form className="space-y-3" onSubmit={submit}>
        <h1 className="text-lg font-semibold text-teal-800">Restore my record</h1>
        <input className={input} inputMode="numeric" maxLength={14} placeholder="12-digit Health ID" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={input} autoComplete="off" placeholder="Recovery code" value={code} onChange={(e) => setCode(e.target.value)} />
        {st.err && <ErrorBox message={st.err} />}
        <Btn type="submit" disabled={!ok || st.busy}>{st.busy ? 'Restoring…' : 'Restore'}</Btn>
      </form>
    </Card>
  );
}

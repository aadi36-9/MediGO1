import { useCallback, useEffect, useState } from 'react';

export default function useAsync(fn, deps = []) {
  const [s, setS] = useState({ loading: true, error: null, data: null });
  const reload = useCallback(() => {
    setS((x) => ({ ...x, loading: true, error: null }));
    fn()
      .then((data) => setS({ loading: false, error: null, data }))
      .catch((e) => setS({ loading: false, error: e.message, data: null }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}

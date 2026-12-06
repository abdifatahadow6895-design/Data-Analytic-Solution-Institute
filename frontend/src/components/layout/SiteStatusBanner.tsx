import { useEffect, useState } from 'react';
import api from '@/services/api';

/** Public notice driven by the saved maintenance and registration settings. */
export function SiteStatusBanner() {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api
      .get('/site/status')
      .then((res) => {
        const text = res.data?.data?.notice as string | null | undefined;
        if (!cancelled) setNotice(text || null);
      })
      .catch(() => {
        if (!cancelled) setNotice(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!notice) return null;

  return (
    <div role="status" className="bg-amber-100 px-4 py-3 text-center text-sm text-amber-950">
      {notice}
    </div>
  );
}

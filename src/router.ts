import { useEffect, useState } from 'react';

export function useRoute(): string[] {
  const parse = () => (window.location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const [r, setR] = useState<string[]>(parse);
  useEffect(() => {
    const h = () => { setR(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return r;
}
export const go = (path: string) => { window.location.hash = '#/' + path.replace(/^\//, ''); };
export const href = (path: string) => '#/' + path.replace(/^\//, '');

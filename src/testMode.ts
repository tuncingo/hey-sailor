import { create } from 'zustand';

// Hidden QA mode: ?test=1 turns it on (remembered on this device), ?test=0 turns it off.
const KEY = 'heysailor.test';

function init(): boolean {
  let on = false;
  try {
    const q = new URLSearchParams(window.location.search).get('test');
    if (q === '1') localStorage.setItem(KEY, '1');
    else if (q === '0') localStorage.removeItem(KEY);
    on = localStorage.getItem(KEY) === '1';
    if (q !== null) {
      const u = new URL(window.location.href);
      u.searchParams.delete('test');
      window.history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
  } catch { /* storage unavailable */ }
  return on;
}

export const useTest = create<{ on: boolean }>(() => ({ on: init() }));

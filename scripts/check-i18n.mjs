import { readFileSync } from 'node:fs';
const langs = ['tr', 'en', 'fr', 'it', 'es', 'ru'];
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) typeof v === 'object' && v !== null ? flat(v, p + k + '.', out) : (out[p + k] = v); return out; };
const base = flat(JSON.parse(readFileSync('src/locales/tr.json', 'utf8')));
let bad = 0;
for (const l of langs.slice(1)) {
  const f = flat(JSON.parse(readFileSync(`src/locales/${l}.json`, 'utf8')));
  const miss = Object.keys(base).filter((k) => !(k in f)), extra = Object.keys(f).filter((k) => !(k in base));
  const empty = Object.keys(f).filter((k) => f[k] === '');
  if (miss.length || extra.length || empty.length) { bad++; console.log(l, { missing: miss.slice(0, 10), extra: extra.slice(0, 10), empty: empty.slice(0, 5) }); }
  else console.log(l, 'OK', Object.keys(f).length, 'keys');
}
process.exit(bad ? 1 : 0);

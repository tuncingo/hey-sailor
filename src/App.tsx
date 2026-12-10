import { useStore } from './store';
import { useRoute } from './router';
import Onboarding from './components/Onboarding';
import MapScreen from './components/MapScreen';
import Settings from './components/Settings';
import Glossary from './components/Glossary';
import Soon from './components/Soon';
import Level1Hub from './levels/level1/Level1Hub';
import Lesson from './levels/level1/Lesson';
import Level2Hub from './levels/level2/Level2Hub';
import KnotPage from './levels/level2/KnotPage';
import KnotTest from './levels/level2/KnotTest';
import Exam from './levels/level1/Exam';
import { levelStatus } from './store';
import l1 from './content/level1.json';
import TestPanel from './components/TestPanel';

export default function App() {
  return (<><Screen /><TestPanel /></>);
}

function Screen() {
  const s = useStore();
  const r = useRoute();
  if (!s.onboarded) return <Onboarding />;
  const st = levelStatus(s, l1.lessons.length);
  const [a, b, c] = r;
  if (a === 'settings') return <Settings />;
  if (a === 'glossary') return <Glossary />;
  if (a === 'l1') {
    if (b === 'lesson' && c) return <Lesson key={c} id={c} />;
    if (b === 'exam') return <Exam />;
    return <Level1Hub />;
  }
  if (a === 'l2' && st.unlocked[2]) {
    if (b === 'knot' && c) return <KnotPage key={c} id={c} />;
    if (b === 'test') return <KnotTest />;
    return <Level2Hub />;
  }
  if (a && /^l[34]$/.test(a)) return st.unlocked[+a[1]] ? <Soon level={+a[1]} /> : <MapScreen />;
  return <MapScreen />;
}

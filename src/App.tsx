import { useStore } from './store';
import { useRoute } from './router';
import Onboarding from './components/Onboarding';
import MapScreen from './components/MapScreen';
import Settings from './components/Settings';
import Glossary from './components/Glossary';
import Level4Hub from './levels/level4/Level4Hub';
import RouteRun from './levels/level4/RouteRun';
import Level1Hub from './levels/level1/Level1Hub';
import Lesson from './levels/level1/Lesson';
import Level2Hub from './levels/level2/Level2Hub';
import KnotPage from './levels/level2/KnotPage';
import KnotTest from './levels/level2/KnotTest';
import KnotReview from './levels/level2/KnotReview';
import Level3Hub from './levels/level3/Level3Hub';
import Checklist from './levels/level3/Checklist';
import SailPage from './levels/level3/SailPage';
import Academy from './levels/level3/Academy';
import LessonRun from './levels/level3/LessonRun';
import Certificate from './levels/level3/Certificate';
import { ALL_IDS, type LessonId } from './levels/level3/lessons';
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
    if (b === 'review') return <KnotReview />;
    return <Level2Hub />;
  }
  if (a === 'l3' && st.unlocked[3]) {
    if (b === 'prep') return <Checklist />;
    if (b === 'sail') return <SailPage />;
    if (b === 'academy') return <Academy />;
    if (b === 'cert') return s.certL3 ? <Certificate /> : <Academy />;
    if (b === 'lesson' && c && (ALL_IDS as readonly string[]).includes(c)) return <LessonRun key={c} id={c as LessonId} />;
    return <Level3Hub />;
  }
  if (a === 'l4' && st.unlocked[4]) {
    if (b === 'route' && c) return <RouteRun key={c} id={c} />;
    return <Level4Hub />;
  }
  return <MapScreen />;
}

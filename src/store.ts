import { create } from 'zustand';
import { ROUTES } from './levels/level4/routes';

export type Lang = 'tr' | 'en' | 'fr' | 'it' | 'es' | 'ru';
export const LANGS: { code: Lang; native: string }[] = [
  { code: 'tr', native: 'Türkçe' },
  { code: 'en', native: 'English' },
  { code: 'fr', native: 'Français' },
  { code: 'it', native: 'Italiano' },
  { code: 'es', native: 'Español' },
  { code: 'ru', native: 'Русский' },
];

export interface RouteResult { arrived: boolean; eff: number; tacks: number; sailedNm: number; anchorOk: boolean; quiz: number; best: number }

export interface Persisted {
  name: string;
  lang: Lang;
  onboarded: boolean;
  lessons: Record<string, number>; // lessonId -> best score %
  examBest: number;
  examPassed: boolean;
  knots: string[]; // Level 2 (stage 2)
  prep: string[]; // Level 3 "neta et" checklist items done
  academy: Record<string, number>; // Level 3 lesson id -> best score %
  certDate: string;
  certL3: boolean; // Level 3 certificate
  l4: Record<string, RouteResult>; // Level 4 results per route id
  l4Ack: boolean; // the “training only, not for navigation” notice was acknowledged
  easyMode: boolean;
  quality: 'auto' | 'low' | 'high';
}

const KEY = 'heysailor.v2';
const defaults: Persisted = {
  name: '', lang: 'tr', onboarded: false, lessons: {}, examBest: 0, examPassed: false,
  knots: [], prep: [], academy: {}, certDate: '', certL3: false, l4: {}, l4Ack: false, easyMode: false, quality: 'auto',
};

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch { /* storage unavailable */ }
  return { ...defaults };
}
function save(s: Persisted) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

interface Actions {
  update: (p: Partial<Persisted>) => void;
  setLesson: (id: string, pct: number) => void;
  setExam: (pct: number, passed: boolean) => void;
  reset: () => void;
}
export const useStore = create<Persisted & Actions>((set, get) => {
  const commit = (p: Partial<Persisted>) => {
    set(p);
    const { update, setLesson, setExam, reset, ...data } = get();
    void update; void setLesson; void setExam; void reset;
    save(data as Persisted);
  };
  return {
    ...load(),
    update: commit,
    setLesson: (id, pct) => {
      const prev = get().lessons[id] ?? 0;
      commit({ lessons: { ...get().lessons, [id]: Math.max(prev, pct) } });
    },
    setExam: (pct, passed) => commit({ examBest: Math.max(get().examBest, pct), examPassed: get().examPassed || passed }),
    reset: () => commit({ ...defaults }),
  };
});

/** the 5 basic knots — required for Level 3 (sheet bend & double bowline are optional) */
export const BASIC_KNOTS = ['bowline', 'clovehitch', 'reefknot', 'figure8', 'cleathitch'];
/** a route counts as finished when the student arrived, anchored correctly and passed the chart-reading mini test (≥ 3/5) */
export const routeDone = (r?: RouteResult) => !!r && r.arrived && r.anchorOk && r.quiz >= 3;
export const LESSON_PASS = 66; // % required to complete a lesson quiz
export const EXAM_PASS = 70;

export function levelStatus(s: Persisted, lessonCount: number) {
  const lessonsDone = Object.values(s.lessons).filter((v) => v >= LESSON_PASS).length;
  const l1 = s.examPassed;
  const l2 = BASIC_KNOTS.every((id) => s.knots.includes(id));
  return {
    lessonsDone, lessonCount,
    unlocked: { 1: true, 2: l1, 3: l1 && l2, 4: l1 && l2 && s.certL3 } as Record<number, boolean>,
    done: { 1: l1, 2: l2, 3: s.certL3, 4: ROUTES.length > 0 && ROUTES.every((r) => routeDone(s.l4[r.id])) } as Record<number, boolean>,
  };
}

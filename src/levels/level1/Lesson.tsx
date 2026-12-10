import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LESSON_PASS, useStore } from '../../store';
import TopBar from '../../components/TopBar';
import Quiz from '../../components/Quiz';
import { go } from '../../router';
import data from '../../content/level1.json';
import PartsDiagram from './diagrams/PartsDiagram';
import WindDiagram from './diagrams/WindDiagram';
import TrimDiagram from './diagrams/TrimDiagram';
import SidesDiagram from './diagrams/SidesDiagram';
import RowDiagram from './diagrams/RowDiagram';
import SafetyDiagram from './diagrams/SafetyDiagram';
import WeatherDiagram from './diagrams/WeatherDiagram';

const DIAGRAMS: Record<string, () => React.ReactElement> = {
  parts: PartsDiagram, wind: WindDiagram, trim: TrimDiagram, sides: SidesDiagram, row: RowDiagram, safety: SafetyDiagram, weather: WeatherDiagram,
};

export default function Lesson({ id }: { id: string }) {
  const { t } = useTranslation();
  const setLesson = useStore((s) => s.setLesson);
  const [quiz, setQuiz] = useState(false);
  const idx = data.lessons.findIndex((l) => l.id === id);
  const lesson = data.lessons[idx];
  if (!lesson) { go('l1'); return null; }
  const Diagram = DIAGRAMS[lesson.diagram];
  const sections = t(`l1.lessons.${id}.s`, { returnObjects: true }) as { h: string; p: string }[];
  const next = data.lessons[idx + 1];
  const items = lesson.questions.map((q) => ({ key: `l1.lessons.${id}.q.${q.id}`, answer: q.a }));
  return (
    <div className="app">
      <TopBar title={t(`l1.lessons.${id}.title`)} back="l1" />
      {!quiz ? (
        <div className="card lesson-body rise">
          <div className="pill">{t('l1.lesson')} {idx + 1} / {data.lessons.length}</div>
          <h2 style={{ marginTop: 10 }}>{t(`l1.lessons.${id}.title`)}</h2>
          {sections.map((s, i) => (
            <div key={i}>
              <h3>{s.h}</h3><p>{s.p}</p>
              {i === 0 && <Diagram />}
            </div>
          ))}
          <div className="tip">💡 {t(`l1.lessons.${id}.tip`)}</div>
          <button className="btn block" onClick={() => { setQuiz(true); window.scrollTo(0, 0); }}>{t('l1.startQuiz')}</button>
        </div>
      ) : (
        <Quiz
          items={items} passPct={LESSON_PASS}
          passText={t('l1.lessonPass')} failText={t('l1.lessonFail')}
          onDone={(pct, passed) => { setLesson(id, pct); if (passed && next) go(`l1/lesson/${next.id}`); else go('l1'); }}
        />
      )}
    </div>
  );
}

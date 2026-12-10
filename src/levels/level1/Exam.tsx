import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EXAM_PASS, useStore } from '../../store';
import TopBar from '../../components/TopBar';
import Quiz from '../../components/Quiz';
import { go } from '../../router';
import data from '../../content/level1.json';

function pick<T>(a: T[], n: number): T[] { return [...a].sort(() => Math.random() - 0.5).slice(0, n); }

export default function Exam() {
  const { t } = useTranslation();
  const setExam = useStore((s) => s.setExam);
  const [started, setStarted] = useState(false);
  const [fin, setFin] = useState<boolean | null>(null);
  const items = useMemo(
    () => data.lessons.flatMap((l) => pick(l.questions, data.examPerLesson).map((q) => ({ key: `l1.lessons.${l.id}.q.${q.id}`, answer: q.a }))).sort(() => Math.random() - 0.5),
    [started], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return (
    <div className="app">
      <TopBar title={t('l1.examTitle')} back="l1" />
      {!started ? (
        <div className="card center rise">
          <h2>{t('l1.examTitle')}</h2>
          <p>{t('l1.examRules', { n: items.length, pass: EXAM_PASS })}</p>
          <button className="btn block" onClick={() => setStarted(true)}>{t('l1.examStart')}</button>
        </div>
      ) : fin === true ? (
        <div className="card center rise">
          <div style={{ fontSize: '4rem' }}>🎉</div>
          <h2>{t('l1.examPassedTitle')}</h2>
          <p>{t('l1.examPassedText')}</p>
          <button className="btn block" onClick={() => go('')}>{t('l1.toMap')}</button>
        </div>
      ) : (
        <Quiz
          items={items} passPct={EXAM_PASS} passText={t('l1.examPass')} failText={t('l1.examFail')}
          onDone={(pct, passed) => { setExam(pct, passed); if (passed) setFin(true); else go('l1'); }}
        />
      )}
    </div>
  );
}

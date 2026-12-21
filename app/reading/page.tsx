"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useApp } from "@/components/context";
import { Choices, usePracticeDay } from "@/components/practice";
import { dayLabel } from "@/lib/engine";
import { studyExamples } from "@/lib/expressions";
import { hasReading, inPassage, passageWords } from "@/lib/reading";
import lessons from "./passages.json";
import sample from "./sample.json";
import "./reading.css";

type Attempt = { picks: number[]; graded: boolean };

export default function Reading() {
  const { studyWords, dataset, account } = useApp();
  const course = dataset.datasetId === "sample" ? [sample] : lessons;
  const [day, setDay] = usePracticeDay(course.length);
  const [attempts, setAttempts] = useState<Record<number, Attempt>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  if (!hasReading(dataset.datasetId, account.library.book))
    return <main className="page">이 판본에는 연결된 독해 문제가 없습니다.</main>;

  const { passage, translation, questions } = course[day - 1];
  const { picks, graded } = attempts[day] ?? { picks: [], graded: false };
  const count = questions.filter((_, i) => picks[i] !== undefined).length;
  const score = questions.filter((q, i) => q.answer === picks[i]).length;
  const vocabulary = graded
    ? passageWords(studyWords, day, passage).flatMap((w) => {
        const matches = studyExamples(w, account.library.book).filter(
          ({ phrase }) => phrase && inPassage(passage, phrase),
        );
        return matches.length
          ? matches
          : [{ phrase: w.word, meaning: w.meaningsKo.join(" · ") }];
      })
    : [];
  const update = (attempt: Attempt) =>
    setAttempts((prev) => ({ ...prev, [day]: attempt }));
  const top = () => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  const go = (to: number) => {
    setDay(to);
    top();
  };
  return (
    <main className="page reading space-y-4">
      <div className="row heading">
        <h1 ref={heading} tabIndex={-1}>독해 연습</h1>
        {course.length > 1 ? (
          <select aria-label="독해 DAY" value={day} onChange={(e) => go(Number(e.target.value))}>
            {course.map((item) => (
              <option key={item.day} value={item.day}>
                {dayLabel(item.day)}{attempts[item.day]?.graded ? " ✓" : ""}
              </option>
            ))}
          </select>
        ) : <span className="accent">체험 문제</span>}
      </div>
      <section className="panel pad">
        <div className="row">
          <h2>{dayLabel(day)} 지문</h2>
          <strong className="accent" role="status">
            {graded ? `${questions.length}문제 중 ${score}개 정답` : `${count} / ${questions.length} 선택`}
          </strong>
        </div>
        <p className="passage" lang="en">{passage}</p>
        {graded ? (
          <div className="interpretation">
            <h3>전체 해석</h3>
            <p>{translation}</p>
            <h3>지문 속 DAY 어휘와 표현</h3>
            <dl>
              {vocabulary.map(({ phrase, meaning }) => (
                <div key={phrase}>
                  <dt lang="en">{phrase}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="muted text-sm mt-4">두 문제를 풀고 채점하면 전체 해석과 해설이 나와요.</p>
        )}
      </section>
      {questions.map((q, i) => (
        <section key={i} className="panel pad question">
          <p className="accent text-sm font-semibold">문제 {i + 1} · {q.type}</p>
          <fieldset>
            <legend>{q.prompt}</legend>
            <Choices question={q} index={i} pick={picks[i]} graded={graded} onPick={(j) => {
              const answers = picks.slice();
              answers[i] = j;
              update({ picks: answers, graded: false });
            }} />
          </fieldset>
          {graded && (
            <div className="reason">
              <strong>{picks[i] === q.answer ? "맞았어요" : "틀렸어요"} · 정답 {q.answer + 1}번</strong>
              <p>{q.explanation}</p>
            </div>
          )}
        </section>
      ))}
      {graded ? (
        <button className="secondary" onClick={() => {
          update({ picks: [], graded: false });
          top();
        }}>
          <RotateCcw size={18} /> 다시 풀기
        </button>
      ) : (
        <button className="primary" disabled={count !== questions.length} onClick={() => {
          update({ picks, graded: true });
          top();
        }}>
          채점하고 해설 보기
        </button>
      )}
      {graded && (
        <Link className="secondary" href={`/grammar?day=${day}`} prefetch={false}>
          {dayLabel(day)} 문법과 구문 분석 <ChevronRight size={18} />
        </Link>
      )}
      {course.length > 1 && (
        <div className="row prevnext">
          <button disabled={day === 1} onClick={() => go(day - 1)}><ChevronLeft />이전 DAY</button>
          <button disabled={day === course.length} onClick={() => go(day + 1)}>다음 DAY<ChevronRight /></button>
        </div>
      )}
    </main>
  );
}

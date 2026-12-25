"use client";

import { Fragment, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, NotebookPen, RotateCcw } from "lucide-react";
import { Selectable } from "@/components/selectable";
import { readingLines } from "@/lib/text-selection";
import { useApp } from "@/components/context";
import { Choices, usePracticeDay, useReviewNotes } from "@/components/practice";
import { dayLabel } from "@/lib/engine";
import { studyExamples } from "@/lib/expressions";
import { hasReading, inPassage, passageWords } from "@/lib/reading";
import lessons from "./passages.json";
import sample from "./sample.json";
import "./reading.css";

type Attempt = { picks: number[]; graded: boolean };

export default function Reading() {
  const { studyWords, dataset, account, busy } = useApp();
  const { pending, saveReview } = useReviewNotes("readingReviewIds");
  const course = dataset.datasetId === "sample" ? [sample] : lessons;
  const [selectedDay, setDay] = usePracticeDay(course.length);
  const [attempts, setAttempts] = useState<Record<number, Attempt>>({});
  const [review, setReview] = useState<(Attempt & { ids: number[] }) | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  if (!hasReading(dataset.datasetId, account.library.book))
    return <main className="page">이 판본에는 연결된 독해 문제가 없습니다.</main>;

  // Hold the current passage and its questions steady while grading updates the queue.
  const day = review?.ids.length ? Math.ceil(review.ids[0] / 2) : selectedDay;
  const { passage, translation, questions: all } = course[day - 1];
  const questions = all
    .map((q, i) => ({ ...q, id: (day - 1) * 2 + i + 1, number: i + 1 }))
    .filter((q) => !review || review.ids.includes(q.id));
  const { picks, graded } = review ?? attempts[day] ?? { picks: [], graded: false };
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
  const update = (attempt: Attempt) => {
    if (review) setReview({ ...review, ...attempt });
    else setAttempts((prev) => ({ ...prev, [day]: attempt }));
  };
  const top = () => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  const go = (to: number) => {
    setDay(to);
    top();
  };
  function openReview(open: boolean) {
    setReview(open ? { ids: pending, picks: [], graded: false } : null);
    top();
  }
  async function grade() {
    if (!(await saveReview(questions, picks))) return;
    update({ picks, graded: true });
    top();
  }
  const header = (
    <div className="row heading">
      <h1 ref={heading} tabIndex={-1}>{review ? "오답 노트" : "독해 연습"}</h1>
      <button className="textbtn accent" disabled={busy} onClick={() => openReview(!review)}>
        <NotebookPen size={18} />{review ? "독해로" : `오답 노트 ${pending.length}`}
      </button>
    </div>
  );
  if (!questions.length)
    return (
      <main className="page reading">
        {header}
        <p className="muted">복습할 오답이 없어요. 독해 문제를 틀리면 이곳에 자동으로 저장돼요.</p>
      </main>
    );
  return (
    <main className="page reading space-y-4">
      {header}
      {review ? (
        <p className="muted">남은 오답 {pending.length}개 · 다시 맞힌 문제는 목록에서 빠져요.</p>
      ) : course.length > 1 ? (
        <select className="w-full" aria-label="독해 DAY" value={day} disabled={busy}
          onChange={(e) => go(Number(e.target.value))}>
          {course.map((item) => (
            <option key={item.day} value={item.day}>
              {dayLabel(item.day)}{attempts[item.day]?.graded ? " ✓" : ""}
            </option>
          ))}
        </select>
      ) : <span className="accent">체험 문제</span>}
      <section className="panel pad">
        <div className="row">
          <h2>{dayLabel(day)} 지문</h2>
          <strong className="accent" role="status">
            {graded ? `${questions.length}문제 중 ${score}개 정답` : `${count} / ${questions.length} 선택`}
          </strong>
        </div>
        <p className="passage" lang="en">{readingLines(day, passage, translation).map((line, i) => (
          <Fragment key={i}>
            <Selectable text={line.text} translation={!graded && line.text.includes("___") ? null : line.translation} />
            {line.space}
          </Fragment>
        ))}</p>
        <p className="muted text-sm mt-3">영어를 꾹 누르면 단어를 등록하거나 선택한 부분을 해석할 수 있어요.</p>
        {graded ? (
          <div className="interpretation">
            <h3>전체 해석</h3>
            <p>{translation}</p>
            <h3>지문 속 DAY 어휘와 표현</h3>
            <dl>
              {vocabulary.map(({ phrase, meaning }) => (
                <div key={phrase}>
                  <dt lang="en"><Selectable heading text={phrase} translation={meaning} /></dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p className="muted text-sm mt-4">채점하면 전체 해석과 해설이 나와요.</p>
        )}
      </section>
      {questions.map((q, i) => (
        <section key={q.id} className="panel pad question">
          <p className="accent text-sm font-semibold">문제 {q.number} · {q.type}</p>
          <fieldset disabled={busy}>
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
        <button className="secondary" disabled={busy} onClick={() => {
          if (review) openReview(pending.length > 0);
          else {
            update({ picks: [], graded: false });
            top();
          }
        }}>
          <RotateCcw size={18} />
          {review ? (pending.length ? "남은 오답 풀기" : "독해로 돌아가기") : "다시 풀기"}
        </button>
      ) : (
        <button className="primary" disabled={busy || count !== questions.length} onClick={grade}>
          채점하고 해설 보기
        </button>
      )}
      {graded && (
        <Link className="secondary" href={`/grammar?day=${day}`} prefetch={false}>
          {dayLabel(day)} 문법과 구문 분석 <ChevronRight size={18} />
        </Link>
      )}
      {!review && course.length > 1 && (
        <div className="row prevnext">
          <button disabled={busy || day === 1} onClick={() => go(day - 1)}><ChevronLeft />이전 DAY</button>
          <button disabled={busy || day === course.length} onClick={() => go(day + 1)}>다음 DAY<ChevronRight /></button>
        </div>
      )}
    </main>
  );
}

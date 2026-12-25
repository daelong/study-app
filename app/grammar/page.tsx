"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, NotebookPen, RotateCcw } from "lucide-react";
import { Selectable } from "@/components/selectable";
import { useApp } from "@/components/context";
import { Choices, usePracticeDay, useReviewNotes } from "@/components/practice";
import { dayLabel } from "@/lib/engine";
import type { GrammarQuestion } from "@/lib/practice";
import { hasReading } from "@/lib/reading";
import lessons from "./lessons.json";
import sample from "./sample.json";
import "../reading/reading.css";
import "./grammar.css";

export default function Grammar() {
  const { dataset, account, busy } = useApp();
  const { pending, saveReview } = useReviewNotes("grammarReviewIds");
  const course = dataset.datasetId === "sample" ? [sample] : lessons;
  const [day, setDay] = usePracticeDay(course.length);
  const [review, setReview] = useState<GrammarQuestion[] | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [graded, setGraded] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  if (!hasReading(dataset.datasetId, account.library.book))
    return <main className="page">이 판본에는 연결된 문법 문제가 없습니다.</main>;

  const lesson = course[day - 1];
  const [before, focus, after] = lesson.example.split(/\[([^\]]+)\]/);
  const questions = review ?? lesson.questions;
  const answered = questions.filter((_, i) => picks[i] !== undefined).length;
  const score = questions.filter((q, i) => picks[i] === q.answer).length;

  function reset(nextDay: number, mistakes = false) {
    if (nextDay !== day) setDay(nextDay);
    setReview(mistakes
      ? pending.slice(0, 5).map((id) => course[Math.floor((id - 1) / 5)].questions[(id - 1) % 5])
      : null);
    setPicks([]);
    setGraded(false);
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  async function grade() {
    if (!(await saveReview(questions, picks))) return;
    setGraded(true);
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "start" });
  }

  return (
    <main className="page reading grammar space-y-4">
      <div className="row heading">
        <h1 ref={heading} tabIndex={-1}>{review ? "오답 노트" : "문법 연습"}</h1>
        <button className="textbtn accent" disabled={busy} onClick={() => reset(day, !review)}>
          <NotebookPen size={18} />{review ? "문법으로" : `오답 노트 ${pending.length}`}
        </button>
      </div>
      {review ? (
        <p className="muted">
          {review.length
            ? `남은 오답 ${pending.length}개 · 다시 맞힌 문제는 목록에서 빠져요.`
            : "복습할 오답이 없어요. 문법 문제를 틀리면 이곳에 자동으로 저장돼요."}
        </p>
      ) : (
        <>
          {course.length > 1 && (
            <select className="w-full" aria-label="문법 DAY" value={day} disabled={busy}
              onChange={(e) => reset(Number(e.target.value))}>
              {course.map((item) => (
                <option key={item.day} value={item.day}>{dayLabel(item.day)} · {item.title}</option>
              ))}
            </select>
          )}
          <section className="panel pad concept">
            <h2>{lesson.title}</h2>
            <p>{lesson.rule}</p>
            <p lang="en" className="grammar-example">
              <Selectable text={before + focus + after} phrase={focus} phraseStart={before.length} translation={lesson.exampleKo} />
            </p>
            <p className="muted">{lesson.exampleKo}</p>
            <h3>{course.length === 1 ? "체험" : dayLabel(day)} 독해 구문 분석</h3>
            <div className="syntax">
              {lesson.parts.map(({ role, text }, i) => (
                <span key={i} data-role={role}>
                  <span lang="en"><Selectable text={text} heading /></span>
                  <small>{role}</small>
                </span>
              ))}
            </div>
            <p>{lesson.translation}</p>
            <p className="muted">{lesson.note}</p>
          </section>
        </>
      )}
      {questions.length > 0 && (
        <>
          <div className="row quiz-head">
            <h2 ref={result} tabIndex={-1} aria-live="polite">
              {graded ? `${questions.length}문제 중 ${score}개 정답` : "빈칸에 알맞은 말은?"}
            </h2>
            <strong className="accent">{graded ? `오답 ${questions.length - score}개` : `${answered} / ${questions.length}`}</strong>
          </div>
          {questions.map((q, i) => (
            <section key={q.id} className="panel pad question">
              <p className="accent text-sm font-semibold">
                {review && dayLabel(Math.ceil(q.id / 5)) + " · "}문제 {(q.id - 1) % 5 + 1}
              </p>
              <fieldset disabled={busy}>
                <legend lang="en"><Selectable text={graded ? q.prompt.replace("_____", q.choices[q.answer]) : q.prompt}
                  translation={graded ? q.translation : null} /></legend>
                <Choices question={q} index={i} graded={graded} pick={picks[i]} onPick={(j) => {
                  const answers = picks.slice();
                  answers[i] = j;
                  setPicks(answers);
                }} />
              </fieldset>
              {graded && (
                <div className="reason">
                  <strong>{picks[i] === q.answer ? "맞았어요" : "틀렸어요"} · 정답 {q.answer + 1}번</strong>
                  <p>{q.translation}</p>
                  <p className="muted">{q.reason}</p>
                </div>
              )}
            </section>
          ))}
          {graded ? (
            <button className="secondary" disabled={busy} onClick={() => reset(day, !!review && !!pending.length)}>
              <RotateCcw size={18} />
              {review ? (pending.length ? "남은 오답 풀기" : "문법으로 돌아가기") : "다시 풀기"}
            </button>
          ) : (
            <button className="primary" disabled={busy || answered !== questions.length} onClick={grade}>
              채점하고 해설 보기
            </button>
          )}
        </>
      )}
      {!review && (
        <Link className="secondary" href={`/reading?day=${day}`} prefetch={false}>
          {dayLabel(day)} 독해 풀기 <ChevronRight size={18} />
        </Link>
      )}
      {!review && course.length > 1 && (
        <div className="row prevnext">
          <button disabled={busy || day === 1} onClick={() => reset(day - 1)}><ChevronLeft />이전 DAY</button>
          <button disabled={busy || day === course.length} onClick={() => reset(day + 1)}>다음 DAY<ChevronRight /></button>
        </div>
      )}
    </main>
  );
}

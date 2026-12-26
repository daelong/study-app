"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronLeft, ChevronRight, NotebookPen, RotateCcw, Sparkles } from "lucide-react";
import type { Lesson } from "@/app/grammar/lesson";
import type { GrammarPoint } from "@/app/grammar/bank";
import type { readingQuestions } from "@/app/reading/bank";
import { mutationHeaders } from "@/lib/cloud";
import {
  daySize, nextUnanswered, positionOf, questionCount, questionPosition, recordAnswer,
  type Question, type Subject,
} from "@/lib/practice";
import { hasReading } from "@/lib/reading";
import { useApp } from "./context";
import { Meter } from "./shared";
import { Selectable } from "./selectable";

const names = { grammar: "문법", reading: "독해" };

type Exercises = {
  grammar: Question & { lesson?: Lesson; point?: GrammarPoint };
  reading: ReturnType<typeof readingQuestions>[number];
};

function usePracticeDay<Q>(body: string | null) {
  type Day = { questions: Q[]; previousCorrect: number };
  const [result, setResult] = useState<{ body: string; data: Day | null }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load(request: string) {
      try {
        const response = await fetch("/api/practice", {
          method: "POST", headers: mutationHeaders, body: request, signal,
        });
        if (!response.ok) throw new Error("Practice unavailable");
        const data: Day = await response.json();
        if (!signal.aborted) setResult({ body: request, data });
      } catch {
        if (!signal.aborted) setResult({ body: request, data: null });
      }
    }
    void load(body);
    return () => controller.abort();
  }, [body, attempt]);

  function reload() {
    setResult(undefined);
    setAttempt((value) => value + 1);
  }
  return { data: result?.body === body ? result.data : undefined, reload };
}

export function Practice<S extends Subject>({ subject, children, afterGrade }: {
  subject: S;
  children: (items: Exercises[S][], graded: boolean) => ReactNode;
  afterGrade?: (question: Exercises[S]) => ReactNode;
}) {
  type Q = Exercises[S] & { part?: number; parts?: number };
  const { dataset, account, profile, busy, save } = useApp();
  const { settings } = profile;
  const sample = dataset.datasetId === "sample";
  const total = sample ? daySize : questionCount;
  const name = names[subject];
  const back = subject === "grammar" ? "문법으로" : "독해로";
  const other = subject === "grammar" ? "reading" : "grammar";
  const pending = (subject === "grammar" ? settings.grammarReviewIds : settings.readingReviewIds) ?? [];
  const resume = nextUnanswered(settings, subject, total);
  const params = useSearchParams();
  const [current, setCurrent] = useState(() => {
    const n = Number(params.get("question"));
    if (Number.isInteger(n) && n >= 1 && n <= total) return n;
    const day = Number(params.get("day"));
    if (Number.isInteger(day) && day >= 1 && day <= total / daySize)
      return (day - 1) * daySize + 1;
    return resume ?? total;
  });
  // Keep the reviewed passage visible even after it leaves the queue.
  const [review, setReview] = useState<number | null>(null);
  const [draft, setDraft] = useState<Partial<Record<number, number>>>({});
  const [retry, setRetry] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const jump = useRef<HTMLDetailsElement>(null);
  const requested = review || current;
  const { day, index } = positionOf(requested);
  const available = hasReading(dataset.datasetId, account.library.book);
  const { count, body } = useMemo(() => {
    // Score this day locally so grading never triggers another download.
    const previous: Record<string, string> = {};
    let count = 0;
    for (const [key, answers] of Object.entries(settings.practiceAnswers ?? {})) {
      const picks = answers[subject];
      if (!picks) continue;
      count += picks.filter((pick) => pick != null).length;
      if (Number(key) !== day) previous[key] = picks.map((pick) => pick ?? "-").join("");
    }
    return { count, body: JSON.stringify({ subject, day, sample, previous }) };
  }, [day, sample, settings.practiceAnswers, subject]);
  const { data, reload } = usePracticeDay<Q>(available ? body : null);
  if (!available)
    return <main className="page">이 판본에는 연결된 {name} 문제가 없습니다.</main>;
  if (data === undefined)
    return <main className="page" role="status">{name} 문제를 불러오고 있어요.</main>;
  if (!data)
    return (
      <main className="page space-y-4">
        <p role="alert">{name} 문제를 불러오지 못했어요.</p>
        <button className="primary" onClick={reload}>다시 불러오기</button>
      </main>
    );

  // A link, resume point or review ID can refer to either half of a passage.
  const group = data.questions;
  const dayPicks = settings.practiceAnswers?.[day]?.[subject];
  const correct = data.previousCorrect + group.filter((q, i) => dayPicks?.[i] === q.answer).length;
  const offset = (group[index].part ?? 1) - 1;
  const first = index - offset;
  const items = group.slice(first, first + (group[index].parts ?? 1));
  const number = requested - offset;
  const last = number + items.length - 1;
  const paired = items.length === 2;
  const saved = items.map((_, i) => dayPicks?.[first + i]);
  const graded = review !== null ? reviewed : !retry && saved.every((pick) => pick != null);
  // Older records may contain just one answer. Prefill it without showing hints.
  const picks = saved.map((pick, i) =>
    graded && review === null ? pick : draft[i] ?? (retry || review !== null ? null : pick),
  );
  const ready = picks.every((pick) => pick != null);
  const complete = count === total;

  function top() {
    setDraft({});
    setRetry(false);
    setReviewed(false);
    if (jump.current) jump.current.open = false;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function go(to: number) {
    setCurrent(to);
    window.history.replaceState(null, "", `?question=${to}`);
    setReview(null);
    top();
  }
  function openReview() {
    if (pending.length) {
      const pos = questionPosition(subject, pending[0]);
      setReview((pos.day - 1) * daySize + pos.index + 1);
    } else setReview(0);
    top();
  }
  async function grade() {
    if (!ready || graded || busy) return;
    const reviewing = review !== null;
    const next = items.reduce((prior, q, i) =>
      recordAnswer(prior, subject, number + i, q.answer, picks[i], reviewing, total), settings);
    const committed = await save({
      kind: "practice", subject, number, pick: picks[0], secondPick: picks[1], review: reviewing,
      profile: { ...profile, settings: next },
    });
    if (!committed) return;
    if (review !== null) setReviewed(true);
    else {
      window.history.replaceState(null, "", `?question=${number}`);
      setRetry(false);
      setDraft({});
    }
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "nearest" });
    });
  }

  function renderQuestion(q: Q, part: number) {
    const itemNumber = number + part;
    const pick = picks[part];
    return (
      <section className="panel pad question" key={itemNumber}>
        <p className="accent text-sm font-semibold">
          {(paired || review !== null) && `문제 ${itemNumber} · `}{q.type}
        </p>
        <fieldset disabled={busy}>
          <legend lang={subject === "grammar" ? "en" : "ko"}>
            {subject === "grammar" ? (
              <Selectable text={graded ? q.prompt.replace("_____", q.choices[q.answer]) : q.prompt}
                translation={graded ? q.translation : null} />
            ) : q.prompt}
          </legend>
          {q.choices.map((choice, i) => {
            const selected = pick === i;
            const correct = graded && i === q.answer;
            return (
              <label key={i} className={correct ? "correct" : selected && graded ? "miss" : ""}>
                <input type="radio" name={`choice-${itemNumber}`} checked={selected} disabled={graded}
                  onChange={() => setDraft((prior) => ({ ...prior, [part]: i }))} />
                <span>{i + 1}</span>
                {/[가-힣]/.test(choice)
                  ? <span lang="ko">{choice}</span>
                  : <span lang="en"><Selectable text={choice} nested /></span>}
                {correct && <b>정답</b>}
                {selected && graded && !correct && <b>내 답</b>}
              </label>
            );
          })}
        </fieldset>
        {graded && (
          <div className="reason" ref={part === 0 ? result : null} tabIndex={-1} aria-live="polite">
            <strong>{pick === q.answer ? "맞았어요" : "틀렸어요"} · 정답 {q.answer + 1}번</strong>
            {q.translation && <p>{q.translation}</p>}
            <p>{q.explanation}</p>
            {afterGrade?.(q)}
          </div>
        )}
      </section>
    );
  }

  const header = (
    <div className="row heading">
      <h1 ref={heading} tabIndex={-1}>{review !== null ? "오답 노트" : name + " 연습"}</h1>
      <button className="textbtn accent" disabled={busy}
        onClick={review !== null ? () => go(current) : openReview}>
        <NotebookPen size={18} />{review !== null ? back : `오답 노트 ${pending.length}`}
      </button>
    </div>
  );
  if (review === 0)
    return <main className="page reading">{header}<p className="muted">복습할 오답이 없어요.</p></main>;

  return (
    <main className={`page reading ${subject === "grammar" ? "grammar" : paired ? "paired" : ""} space-y-4`}>
      {header}
      {review === null && (subject === "grammar" || account.library.user) && (
        <div className="grid grid-flow-col auto-cols-fr gap-2">
          {subject === "grammar" && (
            <Link href={`/grammar/concepts?lesson=${day}`} className="row panel compact" prefetch={false}>
              <span className="inline accent"><BookOpen size={19} />개념 공부</span>
              <ChevronRight size={18} className="muted hidden min-[400px]:block" />
            </Link>
          )}
          {account.library.user && (
            <Link href={`/${subject}/ai?question=${number}`} className="row panel compact" prefetch={false}>
              <span className="inline accent"><Sparkles size={19} />AI 추가 문제</span>
              <ChevronRight size={18} className="muted hidden min-[400px]:block" />
            </Link>
          )}
        </div>
      )}
      {review !== null ? (
        <p className="muted">남은 오답 {pending.length}개 · 다시 맞히면 목록에서 빠져요.</p>
      ) : (
        <section className="practice-progress">
          <div className="row">
            <strong>{sample && "체험 · "}{count.toLocaleString("ko-KR")} / {total.toLocaleString("ko-KR")}문제 완료</strong>
            <span>정답 {correct.toLocaleString("ko-KR")}개</span>
          </div>
          <Meter value={count} max={total} />
          <details ref={jump}>
            <summary className="row">
              <strong>문제 {number.toLocaleString("ko-KR")}{paired && "~" + last.toLocaleString("ko-KR")}</strong>
              <span className="inline">번호로 이동 <ChevronRight size={16} /></span>
            </summary>
            <form className="row" onSubmit={(event) => {
              event.preventDefault();
              go(Number(new FormData(event.currentTarget).get("number")));
            }}>
              <input aria-label="문제 번호" name="number" type="number" inputMode="numeric"
                required min={1} max={total} placeholder={`1 ~ ${total}`} disabled={busy} />
              <button className="textbtn accent" disabled={busy}>이동</button>
              {resume && <button type="button" className="textbtn" disabled={busy}
                onClick={() => go(resume)}>이어 풀기</button>}
            </form>
          </details>
        </section>
      )}
      {children(items, graded)}
      <div className="questions">{items.map(renderQuestion)}</div>
      {complete && graded && review === null && (
        <p className="accent text-center font-semibold">{name} {total.toLocaleString("ko-KR")}문제를 모두 풀었어요.</p>
      )}
      {!graded ? (
        <button className="primary" disabled={busy || !ready} onClick={grade}>채점하고 해설 보기</button>
      ) : review !== null ? (
        <button className="primary" disabled={busy} onClick={pending.length ? openReview : () => go(current)}>
          {pending.length ? "남은 오답 풀기" : back + " 돌아가기"}<ChevronRight />
        </button>
      ) : (
        <button className="primary" disabled={busy}
          onClick={() => go(last < total ? last + 1 : resume ?? 1)}>
          {last < total ? "다음 문제" : resume ? "남은 문제 이어 풀기" : "처음부터 보기"}<ChevronRight />
        </button>
      )}
      {review === null && (
        <>
          <div className="row prevnext">
            <button disabled={busy || number === 1} onClick={() => go(number - 1)}><ChevronLeft />이전 문제</button>
            {graded ? (
              <button disabled={busy} onClick={() => { top(); setRetry(true); }}>
                <RotateCcw size={16} />다시 풀기
              </button>
            ) : (
              <button disabled={busy || last === total} onClick={() => go(last + 1)}>건너뛰기<ChevronRight /></button>
            )}
          </div>
          <Link className="secondary" href={`/${other}`} prefetch={false}>
            {names[other]} 이어 풀기 <ChevronRight />
          </Link>
        </>
      )}
    </main>
  );
}

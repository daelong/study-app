"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  CircleHelp,
  LoaderCircle,
  CircleCheck,
} from "lucide-react";
import { Selectable } from "@/components/selectable";
import { useApp } from "@/components/context";
import {
  Answer,
  Bookmark,
  LessonButton,
  Meter,
  Speak,
  useNextLesson,
} from "@/components/shared";
import {
  complete,
  dayLabel,
  rate,
  sessionCounts,
  studyDate,
} from "@/lib/engine";
import { ratedProfile } from "@/lib/ratings";
import { hasReading } from "@/lib/reading";
import { ratingLabels, type Rating, type Session } from "@/lib/schema";

const ratings = [
  ["hard", CircleHelp],
  ["good", Check],
] as const;
const names = {
  new: "신규 학습",
  review: "복습",
  retry: "다시 연습",
  hard: "애매한 단어",
  weak: "헷갈린 단어",
  bookmark: "즐겨찾기",
  day: "DAY 학습",
};

function Finished({ session }: { session: Session }) {
  const { stats, start, events, dataset, waiting, retrying, account, profile } =
    useApp();
  const lesson = useNextLesson();
  const extra = session.mode === "new" && stats.fresh > profile.settings.goal;
  return (
    <section className="center panel finish pad">
      <CircleCheck className="accent" size={54} />
      <h1>{extra ? "추가 학습" : names[session.mode]} 완료</h1>
      <p className="muted">
        이번에 단어 {session.ratedIds.length}개를 평가했어요.
      </p>
      {waiting > 0 &&
        (retrying ? (
          <button className="textbtn" onClick={account.refreshCloud}>
            기기에 {waiting}개 저장됨 · 동기화 재시도
          </button>
        ) : (
          <p className="muted text-sm">
            기기에 저장했어요. 동기화 대기 {waiting}개
          </p>
        ))}
      <div className="ratings">
        {sessionCounts(session, events).map(({ rating, count }) => (
          <div key={rating} className={rating}>
            {ratingLabels[rating]}
            <strong>{count}</strong>
          </div>
        ))}
      </div>
      <div className="w-full space-y-3 mb-6">
        <p className="row">
          오늘 새로 학습한 단어<b>{stats.fresh}개</b>
        </p>
        <p className="row">
          오늘 실제 복습<b>{stats.reviews}회</b>
        </p>
        <p className="row">
          전체 진도
          <b>
            {stats.total} / {dataset.words.length.toLocaleString()}
          </b>
        </p>
      </div>
      {(session.mode === "day" || session.mode === "new") &&
        hasReading(dataset.datasetId, account.library.book) && (
          <div className="w-full space-y-3 mb-3">
            <Link href="/grammar" className="secondary" prefetch={false}>
              문법 이어 풀기 <ChevronRight size={18} />
            </Link>
            <Link href="/reading" className="secondary" prefetch={false}>
              독해 이어 풀기 <ChevronRight size={18} />
            </Link>
          </div>
        )}
      {lesson.goalMet && <LessonButton lesson={lesson} />}
      {stats.retry.length > 0 && (
        <button
          className="secondary mt-3"
          onClick={() => start("retry", stats.retry)}
        >
          다시 선택한 {stats.retry.length}개 재시도
        </button>
      )}
      {stats.hard.length > 0 && (
        <button
          className="secondary mt-3"
          onClick={() => start("hard", stats.hard)}
        >
          애매한 단어 {stats.hard.length}개 복습
        </button>
      )}
      <Link href="/" className="textbtn mt-3">
        홈으로 가기
        <ChevronRight size={18} />
      </Link>
    </section>
  );
}

function Card({ session }: { session: Session }) {
  const app = useApp();
  const { studyWords, events, save, busy, notice, waiting, retrying, account } =
    app;
  const [view, setView] = useState<{ base: Session; card: Session } | null>(
    null,
  );
  const s = view?.base === session ? view.card : session;
  const id = s.queue[s.cursor],
    w = studyWords.find((word) => word.id === id)!;
  const previous = s.ratedIds.includes(id)
    ? events.findLast((e) => e.sessionId === s.id && e.wordId === id)
    : undefined;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const face = useRef<HTMLHeadingElement>(null);
  const evaluate = async (r: Rating) => {
    if (busy) return;
    if (previous) {
      if (previous.rating !== r) {
        // Keep the original timestamp and replay later reviews in order.
        const corrected = { ...previous, rating: r };
        const latest = events.findLast((event) => event.wordId === id);
        const profile = latest === previous
          ? ratedProfile(app, corrected, session)
          : app.profile;
        const saved = await save({
          kind: "replace",
          profile,
          events: events.map((event) => event === previous ? corrected : event),
        });
        if (!saved) return;
      }
      move(1);
      return;
    }
    const result = rate(s, r);
    if (!result) {
      if (s.studyDate !== studyDate())
        notice("날짜가 바뀌었어요. 홈에서 새 학습을 시작하세요.");
      return;
    }
    const { event } = result;
    const profile = ratedProfile(app, event, result.session);
    await save({ kind: "edit", profile, event });
  };
  const move = (step: 1 | -1) => {
    if (busy) return;
    if (step === 1 && !previous) {
      void evaluate("good");
      return;
    }
    const cursor = s.cursor + step;
    if (cursor < 0) return;
    setView({
      base: session,
      card: { ...s, cursor: cursor % s.queue.length, revealed: false },
    });
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    face.current?.focus({ preventScroll: true });
  }, [id, s.id]);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || document.querySelector("dialog[open]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  return (
    <>
      <header className="row studybar">
        <Link href="/">
          <ArrowLeft size={20} />홈
        </Link>
        <strong>{dayLabel(w.day)}</strong>
        <Bookmark id={id} />
      </header>
      <div className="row studycount">
        <span>
          {s.mode === "new" && app.stats.fresh >= app.profile.settings.goal
            ? "추가 학습"
            : names[s.mode]}
        </span>
        {retrying ? (
          <button
            className="inline saving retry"
            onClick={account.refreshCloud}
            aria-label="동기화 재시도"
          >
            기기 저장 {waiting}개 · 재시도
          </button>
        ) : (
          busy && (
            <span className="inline saving" role="status">
              <LoaderCircle size={15} className="animate-spin" />
              저장 중
            </span>
          )
        )}
        <span>
          <b>{s.cursor + 1}</b> / {s.queue.length}
        </span>
      </div>
      <Meter value={session.ratedIds.length} max={s.queue.length} />
      <article
        className="panel flash"
        key={id}
        onTouchStart={(e) => {
          touch.current =
            e.touches.length === 1 &&
            !(e.target as Element).closest(".sound, .expression-nav, details")
              ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
              : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          if (!touch.current || document.querySelector("dialog[open]")) return;
          const t = e.changedTouches[0],
            dx = t.clientX - touch.current.x,
            dy = t.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy))
            move(dx < 0 ? 1 : -1);
        }}
      >
        <div className="wordhead">
          <h1 className="face" ref={face} tabIndex={-1}>
            <span className="word" lang="en">
              <Selectable heading text={w.word} translation={w.meaningsKo.join(" · ")} />
            </span>
            <span className="pos">
              {w.partsOfSpeech.join(", ")}
              {w.posInferred ? " *" : ""}
              {w.studyGroup && ` · ${w.studyGroup}`}
            </span>
          </h1>
          <Speak text={w.word} />
        </div>
        <Answer w={w} study />
        {!previous && <p className="prompt">영어를 꾹 눌러 등록·해석 · 왼쪽으로 밀면 암기함</p>}
      </article>
      <div className="controls" aria-busy={busy}>
        {previous && (
          <p className="rated" role="status">
            {previous.rating === "again"
              ? "이전에 ‘다시’로 평가했어요"
              : "평가를 바꾸거나 같은 버튼을 눌러 계속하세요"}
          </p>
        )}
        <div className="ratings" role="group" aria-label="학습 조작">
          <button
            className="back-card"
            disabled={busy || s.cursor === 0}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={20} />
            이전
          </button>
          {previous?.rating === "again" ? (
            <button
              className="secondary col-span-2"
              disabled={busy}
              onClick={() => move(1)}
            >
              학습 계속하기 <ChevronRight size={18} />
            </button>
          ) : (
            ratings.map(([r, Icon]) => (
              <button
                key={r}
                disabled={busy}
                aria-pressed={previous ? previous.rating === r : undefined}
                className={r}
                onClick={() => evaluate(r)}
              >
                <Icon size={19} />
                {ratingLabels[r]}
              </button>
            ))
          )}
        </div>
      </div>
    </>
  );
}
export default function Study() {
  const { profile, today } = useApp();
  const session = profile.active && profile.sessions[profile.active];
  return (
    <main className="study">
      {!session || session.studyDate !== today ? (
        <section className="center empty">
          <h2>
            {session ? "새로운 하루가 시작됐어요" : "진행 중인 학습이 없어요"}
          </h2>
          <Link className="primary" href="/">
            홈으로 가기
          </Link>
        </section>
      ) : complete(session) ? (
        <Finished session={session} />
      ) : (
        <Card key={session.id} session={session} />
      )}
    </main>
  );
}

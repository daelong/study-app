"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Hand,
  Check,
  Minus,
  RotateCcw,
  CircleCheck,
} from "lucide-react";
import { useApp } from "@/components/context";
import { Answer, Bookmark, Meter, Speak } from "@/components/shared";
import {
  complete,
  dayLabel,
  rate,
  replaceSession,
  studyDate,
} from "@/lib/engine";
import { ratingLabels, type Rating, type Session } from "@/lib/schema";

const ratings = [
  ["again", RotateCcw],
  ["hard", Minus],
  ["good", Check],
] as const;
const names = {
  new: "신규 학습",
  review: "복습",
  retry: "다시 연습",
  weak: "헷갈린 단어",
  bookmark: "즐겨찾기",
  day: "DAY 학습",
};

function Finished({ session }: { session: Session }) {
  const { stats, start, events, dataset } = useApp();
  const attempts = events.filter((e) => e.sessionId === session.id);
  const weak = attempts.filter((e) => e.rating !== "good").map((e) => e.wordId);
  return (
    <section className="center panel finish pad">
      <CircleCheck className="accent" size={54} />
      <h1>{names[session.mode]} 완료</h1>
      <p className="muted">이번에 단어 {attempts.length}개를 평가했어요.</p>
      <div className="ratings">
        {ratings.map(([rating]) => (
          <div key={rating} className={rating}>
            {ratingLabels[rating]}
            <strong>
              {attempts.filter((e) => e.rating === rating).length}
            </strong>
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
      {stats.retry.length > 0 && (
        <button className="primary" onClick={() => start("retry", stats.retry)}>
          다시 선택한 {stats.retry.length}개 재시도
        </button>
      )}
      {weak.length > 0 && (
        <button className="secondary mt-3" onClick={() => start("weak", weak)}>
          다시 · 애매함 {weak.length}개 복습
        </button>
      )}
      <Link href="/" className="textbtn mt-3">
        홈으로 가기
        <ChevronRight size={18} />
      </Link>
    </section>
  );
}

function Card({ s }: { s: Session }) {
  const {
    dataset,
    profile,
    events,
    progress,
    updateSession,
    save,
    busy,
    notice,
  } = useApp();
  const id = s.queue[s.cursor],
    w = dataset.words[Number(id) - 1];
  const previous = s.ratedIds.includes(id)
    ? events.find((e) => e.sessionId === s.id && e.wordId === id)
    : undefined;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const suppress = useRef(0);
  const face = useRef<HTMLButtonElement>(null);
  const toggle = () => updateSession({ ...s, revealed: !s.revealed });
  const move = (step: number) => {
    const cursor = s.cursor + step;
    if (cursor >= 0 && cursor < s.queue.length)
      void updateSession({ ...s, cursor, revealed: false });
  };
  useEffect(() => {
    window.scrollTo(0, 0);
    face.current?.focus({ preventScroll: true });
  }, [id, s.id]);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
      if (
        e.code === "Space" &&
        (e.target === document.body || e.target === face.current)
      ) {
        e.preventDefault();
        face.current?.click();
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });
  const evaluate = async (r: Rating) => {
    const result = rate(s, r);
    if (!result) {
      if (s.studyDate !== studyDate())
        notice("날짜가 바뀌었어요. 홈에서 새 학습을 시작하세요.");
      return;
    }
    const next = replaceSession(profile, result.session);
    // A first rating in another mode consumes the same daily goal.
    if (s.mode !== "new" && !progress[id]) delete next.sessions.new;
    await save({ kind: "edit", profile: next, event: result.event });
  };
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
        <span>{names[s.mode]}</span>
        <span>
          <b>{s.cursor + 1}</b> / {s.queue.length}
        </span>
      </div>
      <Meter value={s.ratedIds.length} max={s.queue.length} />
      <article
        className={"panel flash " + (s.revealed ? "open" : "")}
        key={id}
        onTouchStart={(e) => {
          touch.current =
            e.touches.length === 1
              ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
              : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const t = e.changedTouches[0],
            dx = t.clientX - touch.current.x,
            dy = t.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 12 || Math.abs(dy) > 12)
            suppress.current = Date.now() + 400;
          if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy))
            move(dx < 0 ? 1 : -1);
        }}
        onClickCapture={(e) => {
          if (Date.now() < suppress.current && e.detail > 0) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest("button,details"))
            void toggle();
        }}
      >
        <div className="wordhead">
          <button
            className="face"
            ref={face}
            onClick={toggle}
            aria-expanded={s.revealed}
            aria-label={w.word + (s.revealed ? " 뜻 숨기기" : " 뜻 보기")}
          >
            <span className="word" lang="en">
              {w.word}
            </span>
            <span className="pos">
              {w.partsOfSpeech.join(", ")}
              {w.posInferred ? " *" : ""}
            </span>
          </button>
          <Speak word={w.word} />
        </div>
        {s.revealed ? (
          <Answer w={w} />
        ) : (
          <p className="prompt">
            <Hand size={17} />
            카드를 눌러 뜻 확인하기
          </p>
        )}
      </article>
      <div className="controls">
        {previous ? (
          <div className="rated">
            <Check size={18} />
            이미 평가했어요 · {ratingLabels[previous.rating]}
          </div>
        ) : s.revealed ? (
          <div className="ratings">
            {ratings.map(([r, Icon]) => (
              <button
                key={r}
                disabled={busy}
                className={r}
                onClick={() => evaluate(r)}
              >
                <Icon size={19} />
                {ratingLabels[r]}
              </button>
            ))}
          </div>
        ) : (
          <button className="primary" onClick={toggle}>
            뜻 보기
          </button>
        )}
        <div className="row prevnext">
          <button disabled={s.cursor === 0} onClick={() => move(-1)}>
            <ChevronLeft size={18} />
            이전
          </button>
          <span>{s.ratedIds.length}개 평가 완료</span>
          <button
            disabled={s.cursor === s.queue.length - 1}
            onClick={() => move(1)}
          >
            다음
            <ChevronRight size={18} />
          </button>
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
        <Card s={session} />
      )}
    </main>
  );
}

"use client";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronRight,
  RotateCcw,
  Check,
  BookOpen,
} from "lucide-react";
import { useApp } from "@/components/context";
import { addDays, dayLabel, newQueue, pending, complete } from "@/lib/engine";
import { Meter, Modal } from "@/components/shared";
import { useState } from "react";
import { ratingLabels } from "@/lib/schema";

export default function Home() {
  const { dataset, profile, progress, stats, today, start, events } = useApp();
  const { words } = dataset;
  const goal = Math.min(profile.settings.goal, words.length);
  const fresh = newQueue(words, progress, profile.settings, stats.fresh);
  const current = pending(profile, "new", today);
  const other =
    profile.active && profile.active !== "new"
      ? pending(profile, profile.active, today)
      : null;
  const next = words[Number(current?.queue[current.cursor] ?? fresh[0]) - 1];
  const [history, showHistory] = useState(false);
  const percent = Math.min(100, Math.round((stats.fresh / goal) * 100));
  const daily = new Map<string, { fresh: number; reviews: number }>();
  const seen = new Set<string>();
  for (const event of events) {
    const item = daily.get(event.studyDate) ?? { fresh: 0, reviews: 0 };
    if (!seen.has(event.wordId)) {
      item.fresh++;
      seen.add(event.wordId);
    } else item.reviews++;
    daily.set(event.studyDate, item);
  }
  const date = new Date(today + "T00:00Z");
  const allDone = stats.total === words.length;
  const last = profile.sessions.new;
  return (
    <main className="page space-y-4">
      <div className="row heading">
        <h1>오늘의 학습</h1>
        <span className="muted">
          {date.getUTCMonth() + 1}월 {date.getUTCDate()}일{" "}
          {"일월화수목금토"[date.getUTCDay()]}요일
        </span>
      </div>
      <section className="hero panel">
        <div className="row">
          <div>
            <p>신규 단어 목표</p>
            <div className="big">
              {stats.fresh} <span>/ {goal}개</span>
            </div>
            {next ? (
              <p className="course">
                <b>{dayLabel(next.day)}</b>
                {next.category}
              </p>
            ) : (
              <p>
                {allDone
                  ? "모든 단어를 학습했어요!"
                  : "오늘의 목표를 달성했어요!"}
              </p>
            )}
          </div>
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(#ffda84 " + percent + "%, #ffffff30 0)",
            }}
          >
            <span>{percent}%</span>
          </div>
        </div>
        {next ? (
          <button className="primary" onClick={() => start("new", fresh)}>
            {current ? "이어하기" : "오늘 학습 시작"}
            <ArrowRight />
          </button>
        ) : (
          <Link className="primary" href="/review">
            복습하기
            <ArrowRight />
          </Link>
        )}
      </section>
      {other && (
        <Link href="/study" className="panel row compact">
          <span>진행 중인 학습 이어하기</span>
          <b>
            {other.ratedIds.length} / {other.queue.length}{" "}
            <ChevronRight size={18} />
          </b>
        </Link>
      )}
      {!next && last && complete(last) && last.studyDate === today && (
        <div className="panel compact row">
          {(["again", "hard", "good"] as const).map((r) => (
            <span key={r}>
              {ratingLabels[r]}{" "}
              <b>
                {
                  events.filter(
                    (e) => e.sessionId === last.id && e.rating === r,
                  ).length
                }
              </b>
            </span>
          ))}
        </div>
      )}
      <Link href="/review" className="panel row compact">
        <span className="inline">
          <i className="bubble">
            <RotateCcw size={21} />
          </i>
          복습 대기 <b>{stats.due.length}개</b>
        </span>
        <span className="inline accent">
          복습하기
          <ChevronRight size={18} />
        </span>
      </Link>
      <section className="panel pad">
        <div className="row">
          <h2>
            <ChartNoAxesColumn />
            전체 진도
          </h2>
          <strong className="accent">
            {((stats.total / words.length) * 100).toFixed(1)}%
          </strong>
        </div>
        <Meter value={stats.total} max={words.length} />
        <div className="row meta">
          <span>
            학습 <b>{stats.total.toLocaleString()}</b> /{" "}
            {words.length.toLocaleString()}
          </span>
          <span>
            암기 완료 <b>{stats.mastered}개</b>
          </span>
        </div>
      </section>
      <section className="panel pad history">
        <div className="row">
          <h2>
            <CalendarDays />
            학습 기록
          </h2>
          <button className="textbtn" onClick={() => showHistory(true)}>
            전체 보기
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="week">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(today, i - 6),
              item = daily.get(d);
            return (
              <div key={d} aria-label={d + (item ? " 학습" : " 미학습")}>
                <small>{"일월화수목금토"[new Date(d).getUTCDay()]}</small>
                <span className={item ? "done" : i === 6 ? "now" : ""}>
                  {item ? <Check size={19} /> : Number(d.slice(-2))}
                </span>
              </div>
            );
          })}
        </div>
      </section>
      {history && (
        <Modal title="날짜별 학습 기록" onClose={() => showHistory(false)}>
          {!daily.size ? (
            <p className="empty">
              <BookOpen />첫 평가 후 여기에 기록이 쌓여요.
            </p>
          ) : (
            Array.from(daily)
              .sort(([a], [b]) => b.localeCompare(a))
              .map(([date, d]) => (
                <div key={date} className="line row">
                  <strong>{date}</strong>
                  <span>
                    신규 {d.fresh}개 · 복습 {d.reviews}회
                  </span>
                </div>
              ))
          )}
        </Modal>
      )}
    </main>
  );
}

"use client";
import { useApp } from "@/components/context";
import { newQueue, pending } from "@/lib/engine";
import {
  CircleCheck,
  RotateCcw,
  CircleHelp,
  Star,
  Layers,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";

export default function Review() {
  const { today, profile, dataset, progress, stats, start } = useApp();
  const fresh = newQueue(
    dataset.words,
    progress,
    profile.settings,
    stats.fresh,
  );
  const inProgress = pending(profile, "review", today);
  return (
    <main className="page space-y-4">
      <h1 className="heading">복습</h1>
      <section className="panel pad center review">
        {stats.due.length || inProgress ? (
          <>
            <RotateCcw size={36} />
            <h2>복습 대기 {stats.due.length}개</h2>
            <p>복습일이 가장 오래된 단어부터 시작해요.</p>
            <button
              className="primary"
              onClick={() => start("review", stats.due)}
            >
              {inProgress ? "복습 이어하기" : "복습 시작"}
            </button>
          </>
        ) : (
          <>
            <CircleCheck size={42} />
            <h2>오늘 복습 완료</h2>
            <p>
              {stats.next
                ? "다음 복습일은 " + stats.next + "이에요."
                : "학습한 단어가 복습일에 맞춰 여기에 나타나요."}
            </p>
            {fresh.length > 0 && (
              <button className="primary" onClick={() => start("new", fresh)}>
                오늘의 학습으로
              </button>
            )}
          </>
        )}
      </section>
      <h2 className="pt-3">따로 연습하기</h2>
      {(
        [
          ["retry", "다시 선택한 단어", stats.retry, RefreshCw],
          ["hard", "애매한 단어", stats.hard, CircleHelp],
          ["weak", "오늘 헷갈린 단어", stats.weak, Layers],
          ["bookmark", "즐겨찾기", profile.bookmarks, Star],
        ] as const
      ).map(([mode, label, ids, Icon]) => {
        const s = pending(profile, mode, today);
        if (mode === "retry" && !ids.length && !s) return null;
        return (
          <button
            className="panel row compact w-full"
            key={mode}
            disabled={!ids.length && !s}
            onClick={() => start(mode, ids)}
          >
            <span className="inline">
              <i className="bubble">
                <Icon size={20} />
              </i>
              {label}
            </span>
            <span className="inline accent">
              {s ? "이어하기" : ids.length + "개"}
              <ChevronRight size={18} />
            </span>
          </button>
        );
      })}
      <Link className="secondary" href="/words">
        DAY별 학습하기
      </Link>
      <p className="muted text-sm text-center">
        ‘애매한 단어’는 ‘암기함’을 누를 때까지 남아요.
        <br />
        ‘오늘 헷갈린 단어’에는 오늘 다시 외운 단어도 남아요.
      </p>
    </main>
  );
}

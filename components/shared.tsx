"use client";
import { useApp } from "./context";
import { useEffect, useRef } from "react";
import { ArrowRight, Star, Volume2, ChevronDown, X } from "lucide-react";
import { nextLesson } from "@/lib/engine";
import type { Vocab } from "@/lib/schema";

export function useNextLesson() {
  const { dataset, progress, profile, today, stats } = useApp();
  return nextLesson(dataset.words, progress, profile, today, stats.fresh);
}

export function LessonButton({
  lesson,
}: {
  lesson: ReturnType<typeof nextLesson>;
}) {
  const { start, busy } = useApp();
  const { queue, current, goalMet } = lesson;
  if (!queue.length) return null;
  const label = goalMet
    ? current
      ? "추가 학습 이어하기"
      : `다음 ${queue.length}개 학습하기`
    : current
      ? "이어하기"
      : "오늘 학습 시작";
  return (
    <button
      className="primary"
      disabled={busy}
      onClick={() => start("new", queue)}
    >
      {label}
      <ArrowRight size={20} />
    </button>
  );
}

export function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div
      className="track"
      role="progressbar"
      aria-label="진도"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div style={{ width: (100 * value) / max + "%" }} />
    </div>
  );
}
export function Bookmark({ id }: { id: string }) {
  const { profile, bookmark, busy } = useApp(),
    on = profile.bookmarks.includes(id);
  return (
    <button
      className="icon"
      aria-pressed={on}
      disabled={busy}
      aria-label={on ? "즐겨찾기 해제" : "즐겨찾기 추가"}
      onClick={() => bookmark(id)}
    >
      <Star fill={on ? "#ffbf3f" : "none"} color={on ? "#df9415" : undefined} />
    </button>
  );
}
export function Speak({ word }: { word: string }) {
  const { profile, notice } = useApp();
  const speak = () => {
    const fail = () =>
      notice(
        "영어 발음을 재생할 수 없어요. 기기의 영어 음성 설정을 확인해 주세요.",
      );
    try {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) return fail();
      const voices = synth
        .getVoices()
        .filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang));
      const voice = voices.find((v) => /^en[-_]us$/i.test(v.lang)) ?? voices[0];
      if (!voice) return fail();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = voice.lang;
      u.voice = voice;
      u.rate = profile.settings.speed;
      u.onerror = (e) => {
        if (!["canceled", "interrupted"].includes(e.error)) fail();
      };
      synth.cancel();
      synth.speak(u);
    } catch {
      fail();
    }
  };
  useEffect(() => {
    window.speechSynthesis?.getVoices();
  }, []);
  return (
    <button className="icon sound" aria-label="영어 발음 듣기" onClick={speak}>
      <Volume2 />
    </button>
  );
}
export function Answer({ w }: { w: Vocab }) {
  return (
    <div className="answer">
      <h2>{w.meaningsKo.join(" · ")}</h2>
      <div className="example">
        <span>{w.exampleEn ? "예문" : "용례"}</span>
        <p lang="en">{w.exampleEn ?? w.usage}</p>
        {w.translationKo && <p className="translation">{w.translationKo}</p>}
      </div>
      {Boolean(w.sourcePage) && (
        <details className="more">
          <summary>
            자세히 보기
            <ChevronDown size={18} />
          </summary>
          {w.ipa && (
            <p>
              <b>참고 발음</b>
              {w.ipa}
            </p>
          )}
          {w.patterns.length > 0 && (
            <p>
              <b>문법 결합</b>
              {w.patterns.join(" / ")}
            </p>
          )}
          {w.related.length > 0 && (
            <p>
              <b>연계 어휘</b>
              {w.related.join(" · ")}
            </p>
          )}
          {w.examRefs.length > 0 && (
            <p>
              <b>기출 확인 회차</b>
              {w.examRefs.join(", ")}
            </p>
          )}
          {w.senses.map((sense, i) => (
            <div key={i}>
              <b>
                {i + 1}. {sense.meaningKo}
              </b>
              <p lang="en">{sense.exampleEn}</p>
              {sense.translationKo && (
                <p className="muted">{sense.translationKo}</p>
              )}
            </div>
          ))}
          <small>
            본문 {w.sourcePage}쪽
            {w.supplementalPage && " · 보충 " + w.supplementalPage + "쪽"}
            {w.posInferred && " · * 추정 품사"}
          </small>
        </details>
      )}
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="panel modal"
      ref={dialog}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className="p-5">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="닫기" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

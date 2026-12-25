"use client";
import { Selectable } from "./selectable";
import { useApp } from "./context";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Square,
  Star,
  Volume2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { nextLesson } from "@/lib/engine";
import { studyExamples } from "@/lib/expressions";
import type { Vocab } from "@/lib/schema";

export function useNextLesson() {
  const { studyWords, progress, profile, today, stats } = useApp();
  return nextLesson(studyWords, progress, profile, today, stats.fresh);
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

// All buttons share the browser's speech queue. Only its owner can stop it.
let activeSpeech: { button: HTMLButtonElement; stop: () => void } | undefined;

function stopWithin(element: HTMLElement) {
  if (activeSpeech && element.contains(activeSpeech.button))
    activeSpeech.stop();
}

// Ask WebKit to use the media channel during a user-requested utterance.
// Some browsers handle speech separately or disallow changing the session.
function requestMediaPlayback() {
  try {
    const session = (
      navigator as Navigator & {
        audioSession?: { type: string };
      }
    ).audioSession;
    const previous = session?.type;
    if (!session || !previous || previous === "playback") return;
    session.type = "playback";
    return () => {
      try {
        if (session.type === "playback") session.type = previous;
      } catch {
        // The document may already be inactive.
      }
    };
  } catch {
    // Speech still works with the browser's default audio routing.
  }
}

export function Speak({
  text,
  label = "영어 발음 듣기",
  caption,
}: {
  text: string;
  label?: string;
  caption?: string;
}) {
  const { profile, notice } = useApp();
  const button = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = button.current!;
    window.speechSynthesis?.getVoices();
    return () => stopWithin(el);
  }, [text]);

  const speak = (el: HTMLButtonElement) => {
    const alreadyPlaying = activeSpeech?.button === el;
    activeSpeech?.stop();
    if (alreadyPlaying) return;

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
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang;
      u.voice = voice;
      u.rate = profile.settings.speed;
      const restoreSession = requestMediaPlayback();
      const finish = () => {
        u.onend = u.onerror = null;
        window.removeEventListener("pagehide", stop);
        activeSpeech = undefined;
        restoreSession?.();
        setPlaying(false);
      };
      const stop = () => {
        finish();
        synth.cancel();
      };
      u.onend = finish;
      u.onerror = (e) => {
        finish();
        if (!["canceled", "interrupted"].includes(e.error)) fail();
      };
      activeSpeech = { button: el, stop };
      window.addEventListener("pagehide", stop);
      setPlaying(true);
      synth.speak(u);
    } catch {
      stopWithin(el);
      fail();
    }
  };
  return (
    <button
      type="button"
      ref={button}
      className={caption ? "sound" : "icon sound"}
      aria-label={playing ? label + " 중지" : label}
      onClick={(e) => speak(e.currentTarget)}
    >
      {playing ? <Square size={16} fill="currentColor" /> : <Volume2 />}
      {caption}
    </button>
  );
}
export function Answer({
  w,
  study = false,
}: {
  w: Vocab;
  study?: boolean;
}) {
  const { account } = useApp();
  const examples = studyExamples(w, account.library.book);
  const wordMeaning = w.meaningsKo.join(" · ");
  const [index, setIndex] = useState(0);
  const active = examples[index];
  const original = w.exampleEn ?? w.usage!;
  const numbered = !study && examples.length > 1;
  const change = (step: number) => {
    setIndex((index + step + examples.length) % examples.length);
  };
  return (
    <>
      {study && examples.length > 1 && (
        <div
          className="expression-nav"
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            e.stopPropagation();
            change(e.key === "ArrowLeft" ? -1 : 1);
          }}
        >
          <button className="icon" aria-label="이전 표현" onClick={() => change(-1)}>
            <ChevronLeft size={19} />
          </button>
          <span aria-live="polite">표현 {index + 1} / {examples.length}</span>
          <button className="icon" aria-label="다음 표현" onClick={() => change(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
      )}
      {(study ? [active] : examples).map((item, i) => (
        <div className="example" key={item.text}>
          <div className="answer space-y-1">
            {i === 0 && <h2>{wordMeaning}</h2>}
            {item.meaning !== wordMeaning && (
              <p className="muted text-sm">
                {item.phrase && <span className="mr-2 font-semibold">표현 뜻</span>}
                {item.meaning}
              </p>
            )}
          </div>
          <p lang="en">
            <Selectable text={item.text} translation={item.translation}
              phrase={item.phrase} phraseStart={item.before.length} meaning={item.meaning} />
          </p>
          {item.translation && <p className="translation">{item.translation}</p>}
          <div className="example-audio">
            {item.phrase && item.phrase !== item.text.replace(/[.?!]$/, "") && (
              <Speak
                text={item.phrase}
                label={numbered ? `표현 ${i + 1} 듣기` : "표현 듣기"}
                caption="표현"
              />
            )}
            <Speak
              text={item.text}
              label={numbered ? `예문 ${i + 1} 듣기` : "예문 듣기"}
              caption="문장"
            />
          </div>
        </div>
      ))}
      {Boolean(w.sourcePage) && (
        <details
          className="more"
          onToggle={(e) => {
            if (!e.currentTarget.open) stopWithin(e.currentTarget);
          }}
        >
          <summary>
            자세히 보기
            <ChevronDown size={18} />
          </summary>
          {active.text !== original && (
            <div>
              <div className="row example-heading">
                <b>교재 {w.exampleEn ? "예문" : "용례"}</b>
                <Speak text={original} label={w.exampleEn ? "교재 예문 듣기" : "용례 듣기"} />
              </div>
              <p lang="en"><Selectable text={original} translation={w.translationKo} /></p>
              {w.translationKo && <p className="muted">{w.translationKo}</p>}
            </div>
          )}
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
          {w.senses.map((sense, i) => !examples.some((item) => item.text === sense.exampleEn) && (
            <div key={i}>
              <div className="row example-heading">
                <b>
                  {i + 1}. {sense.meaningKo}
                </b>
                <Speak
                  text={sense.exampleEn}
                  label={`추가 예문 ${i + 1} 듣기`}
                />
              </div>
              <p lang="en"><Selectable text={sense.exampleEn} translation={sense.translationKo} /></p>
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
    </>
  );
}
export function Modal({
  title,
  onClose,
  closeOnBackdropClick = true,
  children,
}: {
  title: string;
  onClose: () => void;
  closeOnBackdropClick?: boolean;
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
        if (closeOnBackdropClick && e.target === e.currentTarget) onClose();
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

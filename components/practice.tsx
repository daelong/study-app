"use client";
import { useState } from "react";
import { updateReviewIds } from "@/lib/practice";
import { Selectable } from "./selectable";
import { useApp } from "./context";
import { useNextLesson } from "./shared";

export function useReviewNotes(key: "grammarReviewIds" | "readingReviewIds") {
  const { profile, edit } = useApp();
  const pending = profile.settings[key] ?? [];
  async function saveReview(questions: { id: number; answer: number }[], picks: number[]) {
    const ids = updateReviewIds(pending, questions, picks);
    if (ids.length === pending.length && ids.every((id, i) => id === pending[i]))
      return true;
    return edit({ ...profile, settings: { ...profile.settings, [key]: ids } });
  }
  return { pending, saveReview };
}

export function usePracticeDay(total: number) {
  const { studyWords, profile, today } = useApp();
  const next = useNextLesson();
  const [day, setDay] = useState(() => {
    if (total === 1) return 1;
    const requested = typeof window === "undefined" ? 0
      : Number(new URLSearchParams(window.location.search).get("day"));
    if (Number.isInteger(requested) && requested >= 1 && requested <= total)
      return requested;
    const session = profile.active && profile.sessions[profile.active];
    if (session && session.studyDate === today &&
        (session.mode === "day" || session.mode === "new")) {
      const word = studyWords.find((w) => w.id === session.queue[session.cursor]);
      if (word) return word.day;
    }
    return next.word?.day ?? 1;
  });
  function change(to: number) {
    window.history.replaceState(null, "", `?day=${to}`);
    setDay(to);
  }
  return [day, change] as const;
}

export function Choices({ question, index, pick, graded, onPick }: {
  question: { choices: string[]; answer: number };
  index: number;
  pick: number | undefined;
  graded: boolean;
  onPick: (choice: number) => void;
}) {
  return question.choices.map((choice, j) => {
    const selected = pick === j;
    const correct = graded && j === question.answer;
    return (
      <label key={j} className={correct ? "correct" : selected && graded ? "miss" : ""}>
        <input
          type="radio"
          name={`question-${index}`}
          checked={selected}
          disabled={graded}
          onChange={() => onPick(j)}
        />
        <span>{j + 1}</span>
        {/[가-힣]/.test(choice)
          ? <span lang="ko">{choice}</span>
          : <span lang="en"><Selectable text={choice} nested /></span>}
        {correct && <b>정답</b>}
        {selected && graded && !correct && <b>내 답</b>}
      </label>
    );
  });
}

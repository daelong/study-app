"use client";
import { useState } from "react";
import { updateReviewIds } from "@/lib/practice";
import { useApp } from "./context";
import { useNextLesson } from "./shared";

export function usePractice(subject: "grammar" | "reading", day: number) {
  const { profile, edit } = useApp();
  const key = subject === "grammar" ? "grammarReviewIds" : "readingReviewIds";
  const pending = profile.settings[key] ?? [];
  const answers = profile.settings.practiceAnswers ?? {};
  const [drafts, setDrafts] = useState<Record<number, number[]>>({});
  const [review, setReview] = useState<{ ids: number[]; picks: number[]; graded: boolean } | null>(null);
  const completed = (d: number) => !!answers[d]?.[subject];
  const picks = review?.picks ?? drafts[day] ?? answers[day]?.[subject] ?? [];
  const graded = review ? review.graded : !drafts[day] && completed(day);

  function openReview(open: boolean) {
    const ids = subject === "grammar" ? pending.slice(0, 5) : pending;
    setReview(open ? { ids, picks: [], graded: false } : null);
  }
  function pick(index: number, choice: number) {
    const next = picks.slice();
    next[index] = choice;
    if (review) setReview({ ...review, picks: next });
    else setDrafts({ ...drafts, [day]: next });
  }
  function retry() {
    if (review) openReview(pending.length > 0);
    else setDrafts({ ...drafts, [day]: [] });
  }
  async function submit(questions: { id: number; answer: number }[]) {
    const ids = updateReviewIds(pending, questions, picks);
    const settings = { ...profile.settings, [key]: ids };
    // Only grading a full DAY replaces its last result, even on a perfect score.
    if (!review) {
      settings.practiceAnswers = { ...answers, [day]: { ...answers[day], [subject]: picks } };
    }
    const changed = ids.length !== pending.length || ids.some((id, i) => id !== pending[i]);
    if ((!review || changed) && !(await edit({ ...profile, settings }))) return false;
    if (review) setReview({ ...review, graded: true });
    else {
      const next = { ...drafts };
      delete next[day];
      setDrafts(next);
    }
    return true;
  }
  return { pending, review, openReview, picks, graded, completed, pick, retry, submit };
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
        <span lang={/[가-힣]/.test(choice) ? "ko" : "en"}>{choice}</span>
        {correct && <b>정답</b>}
        {selected && graded && !correct && <b>내 답</b>}
      </label>
    );
  });
}

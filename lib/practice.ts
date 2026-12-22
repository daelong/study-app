import type { Settings } from "./schema";

export const daySize = 20;
export const practiceDays = 150;
export const questionCount = daySize * practiceDays;
export type Subject = "grammar" | "reading";
const originalSize = { grammar: 5, reading: 2 };

// Review IDs already stored in profiles must continue to point to the same items.
// The new questions occupy the range after the last original ID.
export function questionId(subject: Subject, day: number, index: number) {
  const size = originalSize[subject];
  return index < size
    ? (day - 1) * size + index + 1
    : practiceDays * size + (day - 1) * (daySize - size) + index - size + 1;
}

export function questionPosition(subject: Subject, id: number) {
  const size = originalSize[subject];
  const extra = id > practiceDays * size;
  const offset = id - 1 - (extra ? practiceDays * size : 0);
  const width = extra ? daySize - size : size;
  return {
    day: Math.floor(offset / width) + 1,
    index: (extra ? size : 0) + offset % width,
  };
}

// Keep the original storage groups internal. Learners navigate by question number.
export function positionOf(number: number) {
  return { day: Math.ceil(number / daySize), index: (number - 1) % daySize };
}

export function nextUnanswered(settings: Settings, subject: Subject, total: number) {
  const start = settings.practiceNext?.[subject] ?? 1;
  for (let i = 0; i < total; i++) {
    const number = (start - 1 + i) % total + 1;
    const { day, index } = positionOf(number);
    if (settings.practiceAnswers?.[day]?.[subject]?.[index] == null) return number;
  }
  return null;
}

export function recordAnswer(
  settings: Settings, subject: Subject, number: number,
  answer: number, pick: number, review: boolean, total: number,
) {
  const { day, index } = positionOf(number);
  const id = questionId(subject, day, index);
  const key = subject === "grammar" ? "grammarReviewIds" : "readingReviewIds";
  const ids = updateReviewIds(settings[key] ?? [], [{ id, answer }], [pick]);
  if (review) return { ...settings, [key]: ids };

  const prior = settings.practiceAnswers?.[day];
  const picks = Array.from({ length: daySize }, (_, i) => prior?.[subject]?.[i] ?? null);
  picks[index] = pick;
  return {
    ...settings,
    [key]: ids,
    practiceAnswers: { ...settings.practiceAnswers, [day]: { ...prior, [subject]: picks } },
    practiceNext: { ...settings.practiceNext, [subject]: number % total + 1 },
  };
}

export type Question = {
  type: string;
  prompt: string;
  choices: string[];
  answer: number;
  explanation: string;
  translation?: string;
};

export type Passage = {
  passage: string;
  translation: string;
  questions: Question[];
};

// Keep unanswered items in the queue and move missed items to the back.
export function updateReviewIds(
  previous: number[],
  questions: { id: number; answer: number }[],
  picks: number[],
) {
  const pending = new Set(previous);
  questions.forEach(({ id, answer }, i) => {
    if (picks[i] === undefined) return;
    pending.delete(id);
    if (picks[i] !== answer) pending.add(id);
  });
  return [...pending];
}

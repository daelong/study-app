export type GrammarQuestion = {
  id: number;
  prompt: string;
  choices: string[];
  answer: number;
  translation: string;
  reason: string;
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

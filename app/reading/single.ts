import type { Passage } from "@/lib/practice";

// The first draft option is correct. Keep the option order stable across visits.
export function single(
  n: number, type: string, prompt: string, passage: string, translation: string,
  options: string[], explanation: string,
): Passage {
  const [correct, ...choices] = options;
  const offset = (n + passage.length) % 3;
  choices.push(...choices.splice(0, offset));
  if (n % 2) choices.reverse();
  const answer = (n * 7 + Math.floor(n / 4) + type.length + prompt.length) % 4;
  choices.splice(answer, 0, correct);
  return { passage, translation, questions: [{ type, prompt, choices, answer, explanation }] };
}

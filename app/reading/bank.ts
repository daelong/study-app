import type { Passage } from "@/lib/practice";
import groups from "../../lib/server/reading/passages.json";
import sample from "./sample.json";

export function readingQuestions(group: number, trial: boolean) {
  // Saved answers refer to the position of each question and choice in this file.
  const items = groups[group - 1].passages;
  const passages: Passage[] = trial ? [sample, ...items.slice(1)] : items;
  return passages.flatMap(({ passage, translation, questions }, passageIndex) =>
    questions.map((q, i) => ({
      ...q, group, passageIndex, passage, passageKo: translation, part: i + 1, parts: questions.length,
    })),
  );
}

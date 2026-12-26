import { daySize, questionId } from "../../lib/practice";
import { practiceStart, relatedQuestionCount } from "./concepts/catalog";
import lessons from "../../lib/server/grammar/lessons.json";
import questions from "../../lib/server/grammar/questions.json";
import related from "../../lib/server/grammar/related.json";
import sample from "./sample.json";

export type GrammarPoint = { title: string; rule: string; day?: number };

// The mixed practice items use their printed question number, not the review ID.
// Reuse the concept library where it teaches the rule, otherwise use a short note.
const points = new Map<number, GrammarPoint>();
for (const entry of related) {
  const { title, rule } = entry.day !== undefined ? lessons[entry.day - 1] : entry;
  const point = { day: entry.day, title, rule };
  for (const number of entry.numbers) points.set(number, point);
}

export function grammarQuestions(group: number, trial: boolean) {
  const start = practiceStart(group) - 1;
  const items = questions.slice(start, start + daySize);
  const lesson = trial ? sample : {
    ...lessons[group - 1],
    // The first five questions keep their original review IDs and concept links.
    questions: items.slice(0, relatedQuestionCount).map(({ prompt, choices, answer, translation, reason }, i) => ({
      id: questionId("grammar", group, i), prompt, choices, answer, translation, reason,
    })),
  };
  return [...lesson.questions, ...items.slice(lesson.questions.length)].map((q, i) => ({
    type: i < lesson.questions.length ? lesson.title : "빈칸에 알맞은 말 고르기",
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    translation: q.translation,
    explanation: q.reason,
    lesson: i < lesson.questions.length ? lesson : undefined,
    point: points.get(items[i].number),
  }));
}

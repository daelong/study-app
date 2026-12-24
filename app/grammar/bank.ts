import { daySize, questionId } from "../../lib/practice";
import { practiceStart, relatedQuestionCount } from "./concepts/catalog";
import lessons from "../../lib/server/grammar/lessons.json";
import questions from "../../lib/server/grammar/questions.json";
import sample from "./sample.json";

export function grammarQuestions(group: number, trial: boolean) {
  const start = practiceStart(group) - 1;
  const items = questions.slice(start, start + daySize);
  const lesson = trial ? sample : {
    ...lessons[group - 1],
    // The first five questions keep their original review IDs and concept links.
    questions: items.slice(0, relatedQuestionCount).map(({ number, ...q }, i) => ({
      id: questionId("grammar", group, i), ...q,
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
  }));
}

import lessons from "./lessons.json";
import sample from "./sample.json";
import { extraGrammar } from "./extra";

export function grammarQuestions(group: number, trial: boolean) {
  const lesson = trial ? sample : lessons[group - 1];
  return [...lesson.questions, ...extraGrammar(group)].map((q, i) => ({
    type: i < lesson.questions.length ? lesson.title : "빈칸에 알맞은 말 고르기",
    prompt: q.prompt,
    choices: q.choices,
    answer: q.answer,
    translation: q.translation,
    explanation: q.reason,
    lesson: i < lesson.questions.length ? lesson : undefined,
  }));
}

import type { Passage } from "@/lib/practice";
import lessons from "./passages.json";
import sample from "./sample.json";
import phrases from "./phrases.json";
import contexts from "./contexts.json";
import { single } from "./single";
import { dialogues } from "./dialogues";
import { extraReading } from "./extra";
import { flowReading } from "./flow";
import { mailReading } from "./mail";
import { argumentsReading } from "./arguments";

function vocabulary(index: number) {
  const [term, ...options] = phrases[index];
  const [passage, translation] = contexts[index];
  return single(index, "문맥 어휘", `윗글에서 ‘${term}’의 의미로 가장 적절한 것은?`,
    passage, translation, options, `이 글에서 ‘${term}’은 ‘${options[0]}’의 의미로 쓰였다.\n${translation}`);
}

export function readingQuestions(group: number, trial: boolean) {
  const [notice, report, ...details] = extraReading(group);
  const [idea, observation, service] = argumentsReading(group);
  const passages: Passage[] = [
    trial ? sample : lessons[group - 1],
    vocabulary(group - 1), ...dialogues(group),
    notice, report, mailReading(group), idea,
    ...details, ...flowReading(group), observation, service,
  ];
  return passages.flatMap(({ passage, translation, questions }) =>
    questions.map((q, i) => ({
      ...q, group, passage, passageKo: translation, part: i + 1, parts: questions.length,
    })),
  );
}

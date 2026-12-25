import { Selectable } from "@/components/selectable";
import type sample from "./sample.json";

export type Lesson = Omit<typeof sample, "questions">;

export function RuleExample({ lesson, explanation }: { lesson: Lesson; explanation?: string }) {
  const [before, focus, after] = lesson.example.split(/\[([^\]]+)\]/);
  return (
    <>
      <p>{lesson.rule}</p>
      <div className="example-pair">
        <p lang="en" className="grammar-example">
          <Selectable text={before + focus + after} phrase={focus}
            phraseStart={before.length} translation={lesson.exampleKo} />
        </p>
        <p className="muted">{lesson.exampleKo}</p>
        {explanation && <p className="example-note">{explanation}</p>}
      </div>
    </>
  );
}

export function SentenceAnalysis({ lesson }: { lesson: Lesson }) {
  return (
    <>
      <div className="syntax">
        {lesson.parts.map(({ role, text }, i) => (
          <span key={i} data-role={role}>
            <span lang="en"><Selectable text={text} heading /></span>
            <small>{role}</small>
          </span>
        ))}
      </div>
      <p>{lesson.translation}</p>
      <p className="muted">{lesson.note}</p>
    </>
  );
}

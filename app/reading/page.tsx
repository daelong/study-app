"use client";

import { useApp } from "@/components/context";
import { Practice } from "@/components/practice";
import { studyExamples } from "@/lib/expressions";
import { inPassage, passageWords } from "@/lib/reading";
import { readingQuestions } from "./bank";
import "./reading.css";

export default function Reading() {
  const { studyWords, account } = useApp();
  return (
    <Practice subject="reading" questions={readingQuestions}>
      {({ group, passage, passageKo, part, parts }, graded) => {
        const vocabulary = graded
          ? passageWords(studyWords, group, passage).flatMap((w) => {
              const matches = studyExamples(w, account.library.book).filter(
                ({ phrase }) => phrase && inPassage(passage, phrase),
              );
              return matches.length
                ? matches
                : [{ phrase: w.word, meaning: w.meaningsKo.join(" · ") }];
            })
          : [];
        return (
          <section className="panel pad" key={passage}>
            {parts > 1 && <p className="accent text-sm font-semibold">공통 지문 · {part} / {parts}</p>}
            <p className="passage" lang="en">{passage}</p>
            {graded && (
              <details className="interpretation">
                <summary>전체 해석{vocabulary.length > 0 && "과 지문 속 표현"}</summary>
                <p>{passageKo}</p>
                {vocabulary.length > 0 && (
                  <dl>
                    {vocabulary.map(({ phrase, meaning }) => (
                      <div key={phrase}>
                        <dt lang="en">{phrase}</dt>
                        <dd>{meaning}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </details>
            )}
          </section>
        );
      }}
    </Practice>
  );
}

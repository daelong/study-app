"use client";

import { Fragment } from "react";
import { useApp } from "@/components/context";
import { Practice } from "@/components/practice";
import { Selectable } from "@/components/selectable";
import { studyExamples } from "@/lib/expressions";
import { inPassage, passageWords, readingTargets, targetRanges } from "@/lib/reading";
import { readingLines } from "@/lib/text-selection";
import "./reading.css";

export default function Reading() {
  const { studyWords, account } = useApp();
  return (
    <Practice subject="reading">
      {(items, graded) => {
        const { group, passageIndex, passage, passageKo, parts } = items[0];
        const targets = readingTargets(items);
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
            {parts > 1 && (
              <p className="accent text-sm font-semibold">
                공통 지문{!graded && " · 두 문제의 답을 모두 고른 뒤 채점하세요."}
              </p>
            )}
            <p className="passage" lang="en">
              {readingLines(group, passage, passageKo, passageIndex).map((line, i) => (
                <Fragment key={i}>
                  <Selectable text={line.text} underline={targetRanges(line.text, targets)}
                    translation={!graded && line.text.includes("___") ? null : line.translation} />
                  {line.space}
                </Fragment>
              ))}
            </p>
            <p className="muted text-sm mt-3">영어를 꾹 누르면 단어를 등록하거나 선택한 부분을 해석할 수 있어요.</p>
            {graded && (
              <details className="interpretation">
                <summary>전체 해석{vocabulary.length > 0 && "과 지문 속 표현"}</summary>
                <p>{passageKo}</p>
                {vocabulary.length > 0 && (
                  <dl>
                    {vocabulary.map(({ phrase, meaning }) => (
                      <div key={phrase}>
                        <dt lang="en"><Selectable heading text={phrase} translation={meaning} /></dt>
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

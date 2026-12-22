"use client";

import { Practice } from "@/components/practice";
import { grammarQuestions } from "./bank";
import { RuleExample, SentenceAnalysis } from "./lesson";
import "../reading/reading.css";
import "./grammar.css";

export default function Grammar() {
  return (
    <Practice subject="grammar" questions={grammarQuestions}>
      {({ lesson }) => lesson && (
        <details className="panel pad concept" key={lesson.day}>
          <summary>개념과 구문 분석 보기</summary>
          <RuleExample lesson={lesson} />
          <h3>독해 구문 분석</h3>
          <SentenceAnalysis lesson={lesson} />
        </details>
      )}
    </Practice>
  );
}

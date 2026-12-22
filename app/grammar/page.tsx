"use client";

import { Practice } from "@/components/practice";
import { grammarQuestions } from "./bank";
import "../reading/reading.css";
import "./grammar.css";

export default function Grammar() {
  return (
    <Practice subject="grammar" questions={grammarQuestions}>
      {({ lesson }) => {
        if (!lesson) return null;
        const [before, focus, after] = lesson.example.split(/\[([^\]]+)\]/);
        return (
          <details className="panel pad concept" key={lesson.day}>
            <summary>개념과 구문 분석 보기</summary>
            <p>{lesson.rule}</p>
            <p lang="en" className="grammar-example">{before}<mark>{focus}</mark>{after}</p>
            <p className="muted">{lesson.exampleKo}</p>
            <h3>독해 구문 분석</h3>
            <div className="syntax">
              {lesson.parts.map(({ role, text }, i) => (
                <span key={i} data-role={role}>
                  <span lang="en">{text}</span>
                  <small>{role}</small>
                </span>
              ))}
            </div>
            <p>{lesson.translation}</p>
            <p className="muted">{lesson.note}</p>
          </details>
        );
      }}
    </Practice>
  );
}

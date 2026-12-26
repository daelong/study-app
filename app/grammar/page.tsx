"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Practice } from "@/components/practice";
import type { GrammarPoint } from "./bank";
import { RuleExample, SentenceAnalysis } from "./lesson";
import "../reading/reading.css";
import "./grammar.css";

function RelatedGrammar({ title, rule, day }: GrammarPoint) {
  return (
    <section className="related-grammar">
      <h3>관련 문법 · {title}</h3>
      <p>{rule}</p>
      {day && (
        <Link href={`/grammar/concepts?lesson=${day}`} prefetch={false} className="textbtn accent">
          개념과 예문 보기 <ChevronRight size={16} />
        </Link>
      )}
    </section>
  );
}

export default function Grammar() {
  return (
    <Practice subject="grammar" afterGrade={({ lesson, point }) => {
      const related = lesson ?? point;
      return related && <RelatedGrammar {...related} />;
    }}>
      {([{ lesson }]) => lesson && (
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

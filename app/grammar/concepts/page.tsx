"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, List, PenLine, Search, X } from "lucide-react";
import { useApp } from "@/components/context";
import { hasReading } from "@/lib/reading";
import { RuleExample, SentenceAnalysis } from "../lesson";
import lessons from "../lessons.json";
import sample from "../sample.json";
import { chapters, practiceStart, relatedQuestionCount } from "./catalog";
import explanations from "./explanations.json";
import "../grammar.css";
import "./concepts.css";

const href = (day: number) => `/grammar/concepts?lesson=${day}`;
const normalize = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "");
const wideLayout = "(min-width: 900px)";

export default function Concepts() {
  const { dataset, account } = useApp();
  const requested = Number(useSearchParams().get("lesson"));
  const current = lessons[requested - 1] ?? lessons[0];
  const trial = dataset.datasetId === "sample";
  const lesson = trial && current.day === 1 ? sample : current;
  const day = lesson.day;
  const chapter = chapters.find((c) => day >= c.start && day <= c.end)!;
  const [search, setSearch] = useState("");
  const query = normalize(search);
  const contents = useRef<HTMLDetailsElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const wide = window.matchMedia(wideLayout);
    function update() {
      if (contents.current) contents.current.open = wide.matches;
    }
    update();
    wide.addEventListener("change", update);
    return () => wide.removeEventListener("change", update);
  }, []);

  function revealCurrent() {
    const box = list.current;
    const link = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box && link && box.clientHeight) {
      const top = link.offsetTop;
      if (top < box.scrollTop || top + link.offsetHeight > box.scrollTop + box.clientHeight)
        box.scrollTop = top - box.clientHeight / 3;
    }
  }
  useEffect(revealCurrent, [day, query]);

  if (!hasReading(dataset.datasetId, account.library.book))
    return <main className="page">이 판본에는 연결된 문법 개념이 없습니다.</main>;

  function openLesson() {
    if (contents.current && !window.matchMedia(wideLayout).matches)
      contents.current.open = false;
    setSearch("");
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function entry(item: typeof lesson) {
    return (
      <Link key={item.day} href={href(item.day)} prefetch={false} onNavigate={openLesson}
        aria-current={item.day === day ? "page" : undefined}>
        <span>{item.day}</span>{item.title}
      </Link>
    );
  }
  const results = query && lessons.filter((item) => /^\d+$/.test(query)
    ? item.day === Number(query)
    : normalize(item.title + " " + item.rule).includes(query),
  );
  const explanation = lesson === sample
    ? "계절에 따라 달라지는 것은 새의 수입니다. of birds를 잠시 빼면 주어의 중심인 단수 명사 number가 보여서 changes를 고를 수 있습니다."
    : explanations[day - 1];
  const first = practiceStart(day);
  return (
    <main className="page grammar concepts">
      <div className="row heading">
        <h1>문법 개념</h1>
        <Link href="/grammar" className="textbtn accent" prefetch={false}>
          <PenLine size={17} />문제 풀이
        </Link>
      </div>
      <div className="concept-layout">
        <details className="panel contents-panel" ref={contents}
          onToggle={(event) => { if (event.target === event.currentTarget) revealCurrent(); }}>
          <summary>
            <List size={19} />개념 목차
            <span className="muted">{chapters.length}개 주제</span><ChevronDown size={18} />
          </summary>
          <div className="search">
            <Search size={18} />
            <input type="search" aria-label="개념 검색" placeholder="개념명, 키워드, 번호"
              value={search} onChange={(e) => setSearch(e.target.value)} />
            {search && <button className="icon" aria-label="검색어 지우기" onClick={() => setSearch("")}>
              <X size={17} />
            </button>}
          </div>
          <div className="concept-index" ref={list}>
            {results ? (
              results.length ? results.map(entry) : <p className="muted" role="status">검색 결과가 없어요.</p>
            ) : chapters.map((c) => (
              <details key={c.start} open={chapter === c}>
                <summary>{c.title}<ChevronDown size={16} /></summary>
                {lessons.slice(c.start - 1, c.end).map(entry)}
              </details>
            ))}
          </div>
        </details>
        <div className="min-w-0">
          <article className="panel pad concept">
            <div className="row lesson-position">
              <span>{chapter.title}</span>
              <span className="muted">{day} / {lessons.length}</span>
            </div>
            <h2 tabIndex={-1} ref={title}>{lesson.title}</h2>
            <RuleExample lesson={lesson} explanation={explanation} />
            <details className="extra-syntax" key={day}>
              <summary>다른 문장으로 구문 분석 연습<ChevronDown size={18} /></summary>
              <SentenceAnalysis lesson={lesson} />
            </details>
            {!trial || day === 1 ? (
              <Link className="primary" href={`/grammar?question=${first}`} prefetch={false}>
                관련 문제 풀기 · {first}~{first + relatedQuestionCount - 1}번 <ChevronRight />
              </Link>
            ) : (
              <p className="trial-limit muted">관련 문제는 정식 과정에서 풀 수 있어요.</p>
            )}
          </article>
          <div className="row lesson-pager">
            {day > 1 && <Link href={href(day - 1)} prefetch={false} onNavigate={openLesson}>
              <ChevronLeft size={18} />이전 개념
            </Link>}
            {day < lessons.length && <Link className="next-concept" href={href(day + 1)} prefetch={false} onNavigate={openLesson}>
              다음 개념<ChevronRight size={18} />
            </Link>}
          </div>
        </div>
      </div>
    </main>
  );
}

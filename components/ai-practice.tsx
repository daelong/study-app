"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Sparkles } from "lucide-react";
import { examKinds, examSet, type ExamSet } from "@/lib/ai-practice";
import { mutationHeaders } from "@/lib/cloud";
import type { Subject } from "@/lib/practice";
import { markedPassage, readingTargets, targetRanges } from "@/lib/reading";
import { Selectable } from "./selectable";
import { useApp } from "./context";
import "@/app/reading/reading.css";

const tabs = ["직접 생성", "검수 문제", "관리자 검수"] as const;
type Mode = typeof tabs[number];
type Action = "generate" | "library" | "export";

const errors: Record<string, string> = {
  not_configured: "AI 생성 설정이 필요해요. 관리자에게 문의해 주세요.",
  daily_limit: "오늘의 AI 사용 한도 50회를 모두 사용했어요. 내일 다시 시도해 주세요.",
  review_failed: "문제 형식이나 정답을 확인하지 못했어요. 주제나 유형을 바꿔 다시 시도해 주세요.",
  admin_required: "관리자만 검수할 수 있어요. 로그인한 계정을 확인해 주세요.",
  invalid_request: "유형과 주제를 확인해 주세요. 주제는 80자까지 입력할 수 있어요.",
  provider: "AI 서비스가 응답하지 않아요. 잠시 후 다시 시도해 주세요.",
};

function download(blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "reviewed-questions.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function AiPractice({ subject }: { subject: Subject }) {
  const { user, admin } = useApp().account.library;
  if (!user) return (
    <main className="page space-y-4">
      <h1>AI 추가 문제</h1>
      <p>로그인하면 기출 유형에 맞춘 문제를 만들 수 있어요.</p>
      <Link className="secondary" href={`/${subject}`}>연습으로 돌아가기</Link>
    </main>
  );
  return <Workspace key={`${user.id}-${admin}-${subject}`} owner={user.id} admin={admin} subject={subject} />;
}

function Workspace({ subject, owner, admin }: { subject: Subject; owner: string; admin: boolean }) {
  const back = Number(useSearchParams().get("question"));
  const name = subject === "grammar" ? "문법" : "독해";
  const [mode, setMode] = useState<Mode>("직접 생성");
  const reviewing = mode === "관리자 검수";
  const browsing = mode === "검수 문제";
  const [reviewSubject, setReviewSubject] = useState(subject);
  const target = reviewing ? reviewSubject : subject;
  const [kind, setKind] = useState<string>(examKinds[subject][0]);
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState<ExamSet | null>(null);
  const [collection, setCollection] = useState<ExamSet[] | null>(null);
  const [index, setIndex] = useState(0);
  const [approved, setApproved] = useState<ExamSet[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Action | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const exercise = browsing ? collection?.[index] : draft;
  const accepted = approved.some((item) => item.passage === draft?.passage);
  const busy = pending !== null;

  async function run(action: Action) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(action);
    setError("");
    if (action === "generate") setDraft(null);
    try {
      const exporting = action === "export";
      const response = await fetch(
        exporting ? "/api/exam/export" : action === "library" ? `/api/exam?subject=${subject}` : "/api/exam",
        {
          signal: controller.signal, cache: "no-store",
          ...(action !== "library" && {
            method: "POST", headers: mutationHeaders,
            body: JSON.stringify(exporting
              ? { owner, sets: approved }
              : { owner, subject: target, kind, topic: topic.trim(), admin: reviewing }),
          }),
        },
      );
      if (exporting && response.ok) {
        const blob = await response.blob();
        if (!controller.signal.aborted) download(blob);
        return;
      }
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setError(response.status === 401 ? "계정을 다시 확인하려면 새로고침해 주세요."
          : exporting ? "파일을 만들지 못했어요. 승인 목록을 확인하고 다시 시도해 주세요."
          : errors[data.error] ?? "요청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.");
      } else if (action === "library") {
        setCollection(examSet.array().parse(data.sets).filter((item) => item.subject === subject));
      } else {
        const item = examSet.parse(data);
        if (item.subject !== target || item.kind !== kind) throw new Error();
        setDraft(item);
      }
    } catch {
      if (!controller.signal.aborted)
        setError("응답을 확인하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      request.current = null;
      setPending(null);
    }
  }

  function selectSubject(next: Subject) {
    setReviewSubject(next);
    setKind(examKinds[next][0]);
    setTopic("");
  }

  function changeMode(next: Mode) {
    if (next === mode || busy) return;
    setMode(next);
    selectSubject(subject);
    setDraft(null);
    setError("");
    if (next === "검수 문제" && !collection) void run("library");
  }

  return (
    <main className={`page space-y-4 ${exercise?.questions.length === 2 ? "reading paired" : ""}`}>
      <div className="row heading">
        <h1>{reviewing ? "AI 문제 검수" : `AI ${name} 연습`}</h1>
        <Link className="textbtn accent" prefetch={false}
          href={`/${subject}${Number.isInteger(back) && back > 0 ? "?question=" + back : ""}`}>
          <ChevronLeft size={17} />{name} 연습
        </Link>
      </div>
      <div className="seg" role="group" aria-label="추가 문제 선택">
        {tabs.map((tab) => (admin || tab !== "관리자 검수") && (
          <button key={tab} aria-pressed={mode === tab} disabled={busy} onClick={() => changeMode(tab)}>
            {tab}
          </button>
        ))}
      </div>
      <p className="muted text-sm">
        {reviewing ? "정답과 오답의 근거, 전체 해석을 직접 확인한 뒤 승인해 주세요."
          : "추가 문제는 기존 진도와 오답 노트에 기록되지 않아요."}
      </p>
      {error && <p role="alert" className="text-sm text-[var(--red)]">{error}</p>}
      {pending && (
        <div className="row panel compact">
          <p role="status">{pending === "generate" ? "문제를 만들고 정답을 검토하고 있어요."
            : pending === "library" ? "검수 문제를 불러오고 있어요." : "파일을 만들고 있어요."}</p>
          <button className="textbtn shrink-0" onClick={() => request.current?.abort()}>
            {pending === "generate" ? "생성 취소" : "취소"}
          </button>
        </div>
      )}
      {exercise ? (
        <>
          {browsing && collection && (
            <div className="row prevnext">
              <button disabled={!index} onClick={() => setIndex(index - 1)}><ChevronLeft />이전</button>
              <strong>{index + 1} / {collection.length}</strong>
              <button disabled={index === collection.length - 1} onClick={() => setIndex(index + 1)}>
                다음<ChevronRight />
              </button>
            </div>
          )}
          <Exercise key={`${mode}-${index}`} item={exercise} reviewing={reviewing} />
          {reviewing && !accepted && (
            <>
              <button className="primary" disabled={busy || approved.length >= 20}
                onClick={() => setApproved([...approved, exercise])}>승인 목록에 추가</button>
              <button className="secondary" disabled={busy} onClick={() => run("generate")}>
                제외하고 다시 만들기
              </button>
            </>
          )}
          {!browsing && (
            <button className="secondary" disabled={busy}
              onClick={() => { setDraft(null); setError(""); window.scrollTo(0, 0); }}>
              {reviewing && !accepted ? "제외하고 유형 바꾸기" : "새 문제 만들기"}
            </button>
          )}
        </>
      ) : browsing ? (
        !busy && (collection ? (
          <p className="panel pad muted">아직 공개된 {name} 검수 문제가 없어요.</p>
        ) : (
          <button className="secondary" onClick={() => run("library")}>검수 문제 다시 불러오기</button>
        ))
      ) : (
        <form className="panel pad space-y-4" onSubmit={(event) => {
          event.preventDefault();
          void run("generate");
        }}>
          {reviewing && (
            <label className="grid gap-2 font-semibold">
              출제 과목
              <select value={target} disabled={busy} onChange={(event) => selectSubject(event.target.value as Subject)}>
                <option value="grammar">문법</option>
                <option value="reading">독해</option>
              </select>
            </label>
          )}
          <label className="grid gap-2 font-semibold">
            문제 유형
            <select value={kind} onChange={(event) => setKind(event.target.value)} disabled={busy}>
              {examKinds[target].map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-2 font-semibold">
            집중할 주제 (선택)
            <input className="min-w-0 rounded-xl border border-[var(--border)] px-3 py-2.5 font-normal"
              value={topic} disabled={busy} maxLength={80} onChange={(event) => setTopic(event.target.value)}
              placeholder={target === "grammar" ? "수 일치, 분사구문 등" : "도서관 이용 조건, 행사 일정 등"} />
          </label>
          <p className="muted text-sm leading-relaxed">
            주제를 입력하면 표현과 의미가 비슷한 기출 문항을 찾고,
            비워 두면 같은 유형에서 무작위로 골라 새 문제를 만들어요.
            입력한 주제는 Ollama Cloud로 전송돼요.
            AI 예문과 합쳐 하루 50회까지 사용할 수 있어요.
          </p>
          <button className="primary" disabled={busy || (reviewing && approved.length >= 20)}>
            <Sparkles />{reviewing ? "검수용 문제 생성" : "문제 생성"}
          </button>
        </form>
      )}
      {reviewing && approved.length > 0 && (
        <section className="panel pad space-y-3">
          <h2 aria-live="polite">승인 목록 {approved.length} / 20</h2>
          <ol>
            {approved.map((item, i) => (
              <li className="row" key={i}>
                <span className="truncate text-sm">
                  {item.subject === "grammar" ? "문법" : "독해"} · {item.kind} · {item.passage}
                </span>
                <button className="textbtn shrink-0" aria-label={`승인 목록 ${i + 1}번 제외`} disabled={busy}
                  onClick={() => setApproved(approved.filter((_, j) => j !== i))}>제외</button>
              </li>
            ))}
          </ol>
          <p className="muted text-sm leading-relaxed">
            배포된 문제와 이번에 승인한 문제를 함께 받아 <code>lib/server/reviewed-questions.json</code>을
            교체하고 다시 배포하세요. 이 화면을 떠나면 승인 목록이 사라져요.
          </p>
          <button className="primary" disabled={busy} onClick={() => run("export")}>
            <Download />승인 문제 JSON 받기
          </button>
        </section>
      )}
    </main>
  );
}

function Exercise({ item, reviewing }: { item: ExamSet; reviewing: boolean }) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(reviewing);
  const result = useRef<HTMLDivElement>(null);
  const ready = item.questions.every((_, i) => picks[i] != null);
  const paired = item.questions.length === 2;
  const passage = item.references.some((ref) => ref.endsWith("· 문맥 어휘"))
    ? markedPassage(item.passage)
    : { text: item.passage, ranges: targetRanges(item.passage, readingTargets(item.questions)) };
  function grade() {
    if (!ready) return;
    setGraded(true);
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <div className="reading space-y-4">
      <section className="panel pad">
        <h2 className="accent text-sm">{item.kind}</h2>
        <p lang="en" className="passage">
          {item.subject === "reading"
            ? <Selectable text={passage.text} underline={passage.ranges} />
            : item.passage}
        </p>
      </section>
      <div className="questions">
        {item.questions.map((question, n) => (
          <section key={n} className="panel pad question">
            {paired && <p className="accent text-sm font-semibold">문제 {n + 1}</p>}
            <fieldset disabled={graded}>
              <legend>{question.prompt}</legend>
              {question.choices.map((choice, i) => {
                const selected = picks[n] === i;
                const correct = graded && question.answer === i;
                return (
                  <label key={i} className={correct ? "correct" : selected && graded ? "miss" : ""}>
                    <input type="radio" name={`choice-${n + 1}`} checked={selected}
                      onChange={() => setPicks({ ...picks, [n]: i })} />
                    <span>{i + 1}</span>
                    <span className="whitespace-pre-line" lang={/[가-힣]/.test(choice) ? "ko" : "en"}>{choice}</span>
                    {correct && <b>정답</b>}
                    {selected && graded && !correct && <b>내 답</b>}
                  </label>
                );
              })}
            </fieldset>
            {graded && (
              <div className="reason" tabIndex={-1} ref={n === 0 ? result : null} aria-live="polite">
                <strong>
                  {!reviewing && (picks[n] === question.answer ? "맞았어요 · " : "틀렸어요 · ")}
                  정답 {question.answer + 1}번
                </strong>
                {item.subject === "grammar" && (
                  <>
                    <h3 className="pt-2">전체 해석</h3>
                    <p>{item.translation}</p>
                    <h3 className="accent pt-2">관련 문법과 정답 해설</h3>
                  </>
                )}
                <p>{question.explanation}</p>
              </div>
            )}
          </section>
        ))}
      </div>
      {graded ? (
        <section className="panel pad space-y-2">
          {item.subject === "reading" && (
            <>
              <h2>전체 해석</h2>
              <p className="whitespace-pre-line leading-relaxed">{item.translation}</p>
            </>
          )}
          <p className="muted pt-2 text-sm">참고한 기출 문항 · {item.references.join(", ")}</p>
        </section>
      ) : (
        <>
          {paired && !ready && <p className="muted text-sm">두 문제의 답을 모두 고르면 채점할 수 있어요.</p>}
          <button className="primary" disabled={!ready} onClick={grade}>채점하고 해설 보기</button>
        </>
      )}
    </div>
  );
}

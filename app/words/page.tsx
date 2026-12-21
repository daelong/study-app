"use client";
import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { useApp } from "@/components/context";
import { Answer, Bookmark, Modal, Speak } from "@/components/shared";
import { dayLabel, type StudyWord } from "@/lib/engine";
import { matchesExpression } from "@/lib/expressions";

const filters = ["전체", "미학습", "학습 중", "애매함", "즐겨찾기"] as const;
const normalize = (s: string) => s.normalize("NFC").toLowerCase().trim();
export default function Words() {
  const { profile, progress, studyWords, account } = useApp();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("전체");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(0);
  const [opened, open] = useState<StudyWord>();
  const groups = [...new Set(studyWords.map((w) => w.studyGroup).filter(Boolean))];
  const bookmarks = new Set(profile.bookmarks);
  const query = normalize(search);
  const results = studyWords.filter((w) => {
    if (group && w.studyGroup !== group) return false;
    const p = progress[w.id];
    if (filter === "미학습" && p) return false;
    if (filter === "학습 중" && (!p || p.state === "mastered")) return false;
    if (filter === "애매함" && p?.lastRating !== "hard") return false;
    if (filter === "즐겨찾기" && !bookmarks.has(w.id)) return false;
    return (
      !query ||
      normalize([w.id, w.word, ...w.meaningsKo].join(" ")).includes(query) ||
      (query.includes(" ") &&
        matchesExpression(w, query, account.library.book))
    );
  });
  const pages = Math.ceil(results.length / 20),
    current = Math.max(0, Math.min(page, pages - 1));
  const reset = () => {
    setPage(0);
    setSearch("");
    setFilter("전체");
    setGroup("");
    window.scrollTo(0, 0);
  };
  const paginate = (index: number) => {
    setPage(index);
    window.scrollTo(0, 0);
  };
  return (
    <main className="page space-y-4">
      <h1 className="heading">단어장</h1>
      <div className="search panel">
        <Search size={20} />
        <input
          type="search"
          aria-label="단어 검색"
          placeholder="번호, 단어, 표현, 한국어 뜻 검색"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        {search && (
          <button
            aria-label="검색어 지우기"
            className="icon"
            onClick={() => {
              setSearch("");
              setPage(0);
            }}
          >
            <X size={18} />
          </button>
        )}
      </div>
      <div className="filters" role="group" aria-label="단어 필터">
        {filters.map((name) => (
          <button
            key={name}
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setPage(0);
            }}
          >
            {name === "즐겨찾기" && <Star size={14} />}
            {name}
          </button>
        ))}
      </div>
      <div className="row flex-wrap">
        <h2 aria-live="polite">
          단어 {results.length.toLocaleString("ko-KR")}개
        </h2>
        {groups.length > 1 && (
          <select
            aria-label="학습 분류"
            value={group}
            onChange={(e) => {
              setGroup(e.target.value);
              setPage(0);
            }}
          >
            <option value="">전체 분류</option>
            {groups.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        )}
      </div>
      {groups.length > 1 && (
        <p className="muted text-sm">
          ‘기출 확인’은 교재에 출처가 있는 단어예요. 나머지 분류는 9급 영어에 맞춘 추천 순서예요.
        </p>
      )}
      <section className="panel listing">
        {results.slice(current * 20, current * 20 + 20).map((w) => (
          <div className="line row" key={w.id}>
            <button className="entry" onClick={() => open(w)}>
              <span className="muted">{w.id}</span>
              <div>
                <b lang="en">{w.word}</b>
                <p className="muted">{w.meaningsKo.join(" · ")}</p>
              </div>
            </button>
            <Bookmark id={w.id} />
          </div>
        ))}
        {!results.length && (
          <div className="empty center">
            <Search />
            조건에 맞는 단어가 없어요.
            <button className="textbtn" onClick={reset}>
              조건 지우기
            </button>
          </div>
        )}
      </section>
      {pages > 1 && (
        <div className="row prevnext">
          <button
            disabled={current === 0}
            onClick={() => paginate(current - 1)}
          >
            <ChevronLeft />
            이전
          </button>
          {current + 1} / {pages}
          <button
            disabled={current >= pages - 1}
            onClick={() => paginate(current + 1)}
          >
            다음
            <ChevronRight />
          </button>
        </div>
      )}
      {opened && (
        <Modal
          title={dayLabel(opened.day) + " · " + opened.id}
          onClose={() => open(undefined)}
        >
          <div className="row py-3">
            <h1 lang="en">{opened.word}</h1>
            <Speak text={opened.word} />
            <Bookmark id={opened.id} />
          </div>
          <p className="muted">
            {opened.partsOfSpeech.join(", ")}
            {opened.posInferred && " *"}
            {opened.studyGroup && ` · ${opened.studyGroup}`}
          </p>
          <Answer w={opened} />
        </Modal>
      )}
    </main>
  );
}

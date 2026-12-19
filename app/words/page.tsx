"use client";
import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { useApp } from "@/components/context";
import { Answer, Bookmark, Modal, Speak } from "@/components/shared";
import { dayLabel } from "@/lib/engine";
import type { Vocab } from "@/lib/schema";

const filters = [
  "전체",
  "미학습",
  "학습 중",
  "애매함",
  "복습 대기",
  "암기 완료",
  "즐겨찾기",
];
const normalize = (s: string) => s.normalize("NFC").toLowerCase().trim();
export default function Words() {
  const { profile, stats, progress, dataset, start } = useApp();
  const words = dataset.words;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(0);
  const [page, setPage] = useState(0);
  const [day, setDay] = useState(0);
  const [opened, open] = useState<Vocab>();
  const [list, setList] = useState(false);
  const bookmarks = new Set(profile.bookmarks);
  const due = new Set(stats.due);
  const query = normalize(search);
  const days = words.filter((w, i) => i === 0 || w.day !== words[i - 1].day);
  const group = day ? words.filter((w) => w.day === day) : words;
  const results = group.filter((w) => {
    const p = progress[w.id];
    return (
      [
        true,
        !p,
        !!p && p.state !== "mastered",
        p?.lastRating === "hard",
        due.has(w.id),
        p?.state === "mastered",
        bookmarks.has(w.id),
      ][filter] &&
      (!query ||
        normalize([w.id, w.word, ...w.meaningsKo].join(" ")).includes(query))
    );
  });
  const browse = list || Boolean(day || query || filter);
  const items = browse ? results : days;
  const pages = Math.ceil(items.length / 20),
    current = Math.max(0, Math.min(page, pages - 1));
  const select = (d: number) => {
    setDay(d);
    setList(!!d);
    setPage(0);
    setSearch("");
    setFilter(0);
    window.scrollTo(0, 0);
  };
  const paginate = (index: number) => {
    setPage(index);
    window.scrollTo(0, 0);
  };
  return (
    <main className="page space-y-4">
      <div className="row heading">
        <h1>단어장</h1>
        <select
          aria-label="DAY 이동"
          value={day}
          onChange={(e) => select(Number(e.target.value))}
        >
          <option value={0}>전체 DAY</option>
          {days.map((w) => (
            <option key={w.id} value={w.day}>
              {dayLabel(w.day)}
            </option>
          ))}
        </select>
      </div>
      <div className="search panel">
        <Search size={20} />
        <input
          type="search"
          aria-label="단어 검색"
          placeholder="번호, 영단어, 한국어 뜻 검색"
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
            onClick={() => setSearch("")}
          >
            <X size={18} />
          </button>
        )}
      </div>
      <div className="filters">
        {filters.map((name, i) => (
          <button
            key={name}
            aria-pressed={filter === i}
            onClick={() => {
              setFilter(i);
              setList(true);
              setPage(0);
            }}
          >
            {name === "즐겨찾기" && <Star size={14} />}
            {name}
          </button>
        ))}
      </div>
      {day > 0 && (
        <button
          className="primary"
          onClick={() =>
            start(
              "day",
              group.map((w) => w.id),
            )
          }
        >
          {dayLabel(day)} 학습하기
          <ChevronRight size={19} />
        </button>
      )}
      <div className="row">
        <h2>
          {browse
            ? "단어 " + results.length.toLocaleString() + "개"
            : "DAY별 진도"}
        </h2>
        <button
          className="textbtn"
          onClick={() => {
            if (browse) select(0);
            else {
              setList(true);
              setPage(0);
            }
          }}
        >
          {browse ? "DAY 목록" : "전체 단어"}
          <ChevronRight size={16} />
        </button>
      </div>
      <section className="panel listing">
        {items.slice(current * 20, current * 20 + 20).map((w) => {
          if (!browse) {
            const batch = words.slice(Number(w.id) - 1, Number(w.id) + 19);
            const learned = batch.filter((b) => progress[b.id]).length;
            return (
              <button
                className="line row day"
                key={w.id}
                onClick={() => select(w.day)}
              >
                <div>
                  <b>{dayLabel(w.day)}</b>
                  <p className="muted">{w.category}</p>
                </div>
                <span>
                  {learned} / {batch.length}
                  <ChevronRight size={18} />
                </span>
              </button>
            );
          }
          return (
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
          );
        })}
        {!items.length && (
          <div className="empty center">
            <Search />
            조건에 맞는 단어가 없어요.
            <button className="textbtn" onClick={() => select(0)}>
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
            <Speak word={opened.word} />
            <Bookmark id={opened.id} />
          </div>
          <p className="muted">
            {opened.partsOfSpeech.join(", ")}
            {opened.posInferred && " *"}
          </p>
          <Answer w={opened} />
        </Modal>
      )}
    </main>
  );
}

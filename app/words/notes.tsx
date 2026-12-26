import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  BookPlus,
  Check,
  ChevronRight,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Selectable } from "@/components/selectable";
import "./words.css";
import { useApp } from "@/components/context";
import { Modal, Speak } from "@/components/shared";
import { mutationHeaders } from "@/lib/cloud";
import { noteSuggestions } from "@/lib/expressions";
import { ratingLabels } from "@/lib/schema";
import {
  exampleRequest,
  reviewedExample,
  suggestedMeaning,
  type ReviewedExample,
  noteLimits,
  termPattern,
  wordKey,
  wordNote,
  wordNotes,
  type WordNote,
} from "@/lib/word-notes";

function Highlight({ note }: { note: WordNote }) {
  const text = note.exampleEn.normalize("NFC").replace(/\s+/g, " ");
  const match = termPattern(note.word).exec(wordKey(text));
  return (
    <Selectable
      text={text}
      translation={note.translationKo}
      phrase={
        (match && text.slice(match.index, match.index + match[0].length)) ||
        undefined
      }
      phraseStart={match?.index}
      meaning={note.meaningKo}
    />
  );
}

const noteRatings = ["hard", "good"] as const;
type NoteRating = (typeof noteRatings)[number];
const fullMessage = "모르는 단어 저장 공간이 가득 찼어요. 기존 단어를 정리하거나 예문을 줄여 주세요.";

export function WordNotes({
  notes,
  onEdit,
}: {
  notes: WordNote[];
  onEdit: (word: string) => void;
}) {
  const { profile, save, busy, notice } = useApp();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<NoteRating | "all">("all");
  const [count, setCount] = useState(20);
  const search = wordKey(query);
  const matching = notes.filter(
    (n) =>
      !search ||
      wordKey(
        [n.word, n.meaningKo, n.exampleEn, n.translationKo].join(" "),
      ).includes(search),
  );
  const results = filter === "all" ? matching : matching.filter((n) => n.rating === filter);

  function rate(note: WordNote, value: NoteRating) {
    if (busy) return;
    const rating = note.rating === value ? "unrated" : value;
    const updated = notes.map((n): WordNote => n === note ? { ...n, rating } : n);
    if (!wordNotes.safeParse(updated).success) return notice(fullMessage);
    void save({
      kind: "note", original: note.word, changes: { rating },
      profile: { ...profile, settings: { ...profile.settings, wordNotes: updated } },
    });
  }

  if (!notes.length)
    return (
      <section className="panel pad center note-empty">
        <BookPlus className="accent" size={32} />
        <h2>따로 외울 단어를 모아 보세요</h2>
        <p className="muted text-sm">
          단어만 먼저 저장하고 나중에 뜻과 예문을 채워도 돼요. DAY 진도와 복습
          일정은 그대로예요.
        </p>
        <button className="primary" onClick={() => onEdit("")}>
          첫 단어 등록하기
        </button>
      </section>
    );
  return (
    <>
      <div className="search panel">
        <Search size={20} />
        <input
          type="search"
          aria-label="모르는 단어 검색"
          placeholder="단어, 뜻, 예문 검색"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCount(20);
          }}
        />
        {query && (
          <button
            className="icon"
            aria-label="검색어 지우기"
            onClick={() => setQuery("")}
          >
            <X size={18} />
          </button>
        )}
      </div>
      <div className="filters note-filters" role="group" aria-label="모르는 단어 필터">
        {(["all", ...noteRatings] as const).map((value) => (
          <button key={value} aria-pressed={filter === value}
            onClick={() => { setFilter(value); setCount(20); }}>
            {value === "all" ? "전체" : ratingLabels[value]}
            <span>{value === "all" ? matching.length : matching.filter((n) => n.rating === value).length}</span>
          </button>
        ))}
      </div>
      <p className="muted text-sm" aria-live="polite">
        {query
          ? `검색 결과 ${results.length}개`
          : !results.length && filter !== "all"
            ? `‘${ratingLabels[filter]}’으로 표시한 단어가 없어요.`
            : "DAY 진도와 복습 일정에 포함되지 않아요."}
      </p>
      {results.slice(0, count).map((n) => (
        <article className="panel pad note-card" key={wordKey(n.word)}>
          <div className="word-pair">
            <h2 lang="en">
              <Selectable heading text={n.word} translation={n.meaningKo} />
            </h2>
            {n.meaningKo && <p className="word-meaning muted">{n.meaningKo}</p>}
          </div>
          {n.exampleEn && (
            <div className="example">
              <p lang="en">
                <Highlight note={n} />
              </p>
              {n.translationKo && (
                <p className="translation">{n.translationKo}</p>
              )}
            </div>
          )}
          <div className="example-audio">
            <Speak text={n.word} caption="단어" />
            {n.exampleEn ? (
              <Speak text={n.exampleEn} label="예문 듣기" caption="문장" />
            ) : (
              <button className="textbtn" onClick={() => onEdit(n.word)}>
                뜻과 예문 채우기 <ChevronRight size={16} />
              </button>
            )}
            <button
              className="icon ml-auto"
              aria-label={`${n.word} 수정`}
              onClick={() => onEdit(n.word)}
            >
              <Pencil size={18} />
            </button>
          </div>
          <div className="ratings" role="group" aria-label={`${n.word} 암기 상태`}>
            {noteRatings.map((rating) => (
              <button key={rating} className={rating} disabled={busy}
                aria-pressed={n.rating === rating} onClick={() => rate(n, rating)}>
                {n.rating === rating && <Check size={17} aria-hidden />}
                {ratingLabels[rating]}
              </button>
            ))}
          </div>
        </article>
      ))}
      {results.length > count && (
        <button className="secondary" onClick={() => setCount(count + 20)}>
          더 보기
        </button>
      )}
    </>
  );
}

const messages: Record<string, string> = {
  not_configured:
    "아직 Ollama Cloud API 키가 설정되지 않았어요. 직접 입력하거나 단어만 저장할 수 있어요.",
  quota_unavailable: "생성 한도를 확인할 수 없어서 요청을 보내지 않았어요.",
  daily_limit: "오늘의 AI 생성 한도를 다 썼어요. 내일 다시 시도해 주세요.",
  invalid_example:
    "입력한 단어가 포함된 예문과 해석을 받지 못했어요. 직접 입력하거나 다시 생성해 주세요.",
  review_failed:
    "AI가 검수를 마치지 못해 초안을 적용하지 않았어요. 직접 입력하거나 다시 생성해 주세요.",
  provider:
    "Ollama Cloud에서 예문을 받지 못했어요. API 키와 사용 한도를 확인해 주세요.",
};

type Details = Omit<WordNote, "word">;
const blank = { meaningKo: "", exampleEn: "", translationKo: "" };
const fieldLabels = {
  meaningKo: "뜻",
  exampleEn: "예문",
  translationKo: "해석",
};

export function NoteEditor({
  word: initialWord,
  initialFields,
  original,
  onClose,
  onSaved,
}: {
  word: string;
  initialFields?: Partial<Details>;
  original?: WordNote;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { studyWords, account, profile, save: commit, busy } = useApp();
  const { book, user } = account.library;
  const notes = profile.settings.wordNotes ?? [];
  const suggest = useMemo(
    () => noteSuggestions(studyWords, book),
    [studyWords, book],
  );
  const [word, setWord] = useState(original?.word ?? initialWord);
  const [fields, setFields] = useState<Partial<Details>>(
    () => {
      const draft = { ...(original ?? initialFields) };
      if (!draft.meaningKo?.trim()) delete draft.meaningKo;
      return draft;
    },
  );
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [typingWord, setTypingWord] = useState(false);
  const [autoMeaning, setAutoMeaning] = useState(() => {
    try {
      return !!user && sessionStorage.getItem(`autoMeaning:${user.id}`) === "on";
    } catch {
      return false;
    }
  });
  const attempted = useRef("");
  const [aiMeaning, setAiMeaning] = useState("");
  const [generated, setGenerated] = useState<ReviewedExample | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const suggestions = useMemo(() => suggest(word), [suggest, word]);
  const suggestion = suggestions[index];
  const { exampleEn, translationKo } = {
    ...blank,
    ...suggestion,
    ...fields,
  };
  const meaningKo = fields.meaningKo ??
    (suggestion?.meaningKo || suggestions.find((item) => item.meaningKo)?.meaningKo || "");
  const input = exampleRequest.safeParse({ word, meaningKo });
  const invalid = word.trim() && !input.success;
  const duplicate = notes.some(
    (n) => n.word !== original?.word && wordKey(n.word) === wordKey(word),
  );
  const locked = busy || generating || lookingUp;
  const review =
    generated &&
    generated.meaningKo === meaningKo &&
    generated.exampleEn === exampleEn &&
    generated.translationKo === translationKo
      ? generated.review
      : null;

  const needsMeaning = !!user && input.success && !duplicate && !meaningKo.trim();
  const autoLookup = useEffectEvent(() => {
    if (needsMeaning && !locked && attempted.current !== wordKey(word))
      void generate(true);
  });
  useEffect(() => {
    if (!autoMeaning || !needsMeaning || typingWord || locked) return;
    const timer = setTimeout(autoLookup, 250);
    return () => clearTimeout(timer);
  }, [autoMeaning, needsMeaning, typingWord, locked, word]);

  async function generate(meaningOnly = false) {
    if (!user || !input.success || locked || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    if (meaningOnly) {
      attempted.current = wordKey(word);
      setLookingUp(true);
    } else setGenerating(true);
    setError("");
    try {
      const response = await fetch("/api/examples", {
        method: "POST",
        headers: mutationHeaders,
        signal: controller.signal,
        body: JSON.stringify(meaningOnly
          ? { action: "meaning", owner: user.id, word: input.data.word, exampleEn }
          : { ...input.data, owner: user.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (meaningOnly && response.status !== 401) {
          setError(
            ["daily_limit", "not_configured", "quota_unavailable"].includes(data.error)
              ? messages[data.error]
              : "뜻을 찾지 못했어요. 직접 입력하거나 다시 시도해 주세요.",
          );
          return;
        }
        setError(
          response.status === 401
            ? "다시 로그인한 뒤 시도해 주세요."
            : (messages[data.error] ??
                "지금은 예문을 생성할 수 없어요. 직접 입력해 주세요."),
        );
        return;
      }
      if (meaningOnly) {
        const { meaningKo } = suggestedMeaning.parse(data);
        setFields((previous) => ({ ...previous, meaningKo }));
        setAiMeaning(meaningKo);
        return;
      }
      setAiMeaning("");
      const result = reviewedExample.parse(data);
      setFields({
        meaningKo: result.meaningKo,
        exampleEn: result.exampleEn,
        translationKo: result.translationKo,
      });
      setGenerated(result);
    } catch {
      if (!controller.signal.aborted)
        setError("AI 요청을 완료하지 못했어요. 연결을 확인해 주세요.");
    } finally {
      request.current = null;
      setGenerating(false);
      setLookingUp(false);
    }
  }

  async function save(remove = false) {
    if (locked) return;
    // A tap on Save can blur the word input before the lookup timer fires.
    if (!remove && autoMeaning && needsMeaning && attempted.current !== wordKey(word))
      return generate(true);
    const current = notes.find((n) => n.word === original?.word);
    if (original && JSON.stringify(current) !== JSON.stringify(original)) {
      setError(
        "다른 곳에서 이 단어를 수정했어요. 닫고 최신 내용을 확인해 주세요.",
      );
      return;
    }
    const remaining = notes.filter((n) => n !== current);
    let changes: Partial<WordNote> | null = null;
    if (remove) {
      if (
        !original ||
        !confirm(`‘${original.word}’을 모르는 단어에서 삭제할까요?`)
      )
        return;
    } else {
      if (duplicate) return;
      const result = wordNote.safeParse({
        word,
        meaningKo,
        exampleEn,
        translationKo,
        ...(original?.rating && { rating: original.rating }),
      });
      if (!result.success) {
        setError(
          translationKo.trim() && !exampleEn.trim()
            ? "해석에 해당하는 영어 예문을 입력해 주세요."
            : "영어 단어 또는 표현을 확인해 주세요.",
        );
        return;
      }
      changes = Object.fromEntries(
        Object.entries(result.data).filter(([field, value]) => original?.[field as keyof WordNote] !== value),
      );
      if (!Object.keys(changes).length) return onSaved();
      remaining.unshift(result.data);
      if (!wordNotes.safeParse(remaining).success) {
        setError(fullMessage);
        return;
      }
    }
    if (
      await commit({
        kind: "note", original: original?.word ?? null, changes,
        profile: { ...profile, settings: { ...profile.settings, wordNotes: remaining } },
      })
    )
      onSaved();
    else
      setError(
        "저장하지 못했어요. 입력한 내용은 그대로예요. 연결과 최신 기록을 확인해 주세요.",
      );
  }

  return (
    <Modal
      title={original ? "모르는 단어 수정" : "모르는 단어 등록"}
      onClose={onClose}
      closeOnBackdropClick={false}
    >
      <form
        className="note-editor"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label>
          영어 단어 또는 표현
          <input
            lang="en"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            required
            maxLength={noteLimits.word}
            disabled={locked}
            value={word}
            placeholder="예) take a break"
            onFocus={() => setTypingWord(true)}
            onBlur={() => setTypingWord(false)}
            onChange={(e) => {
              const next = e.target.value;
              if (wordKey(word) !== wordKey(next)) {
                setIndex(0);
                attempted.current = "";
                if (aiMeaning) {
                  const nextFields = { ...fields };
                  delete nextFields.meaningKo;
                  setFields(nextFields);
                  setAiMeaning("");
                }
                if (
                  generated ||
                  (initialFields && !original && word === initialWord)
                )
                  setFields({});
                setGenerated(null);
              }
              setError("");
              setWord(next);
            }}
          />
        </label>
        <label>
          뜻 <span>선택</span>
          <input
            maxLength={noteLimits.meaning}
            disabled={locked}
            value={meaningKo}
            placeholder="원하는 뜻이 있다면 적어 주세요"
            onChange={(e) => {
              attempted.current = wordKey(word);
              setAiMeaning("");
              setFields({ ...fields, meaningKo: e.target.value });
            }}
          />
        </label>
        {user && (needsMeaning || autoMeaning || aiMeaning) && (
          <div className="meaning-options">
            <div className="row">
              <label>
                <input
                  type="checkbox"
                  checked={autoMeaning}
                  disabled={locked}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    attempted.current = "";
                    setAutoMeaning(enabled);
                    try {
                      sessionStorage.setItem(`autoMeaning:${user.id}`, enabled ? "on" : "off");
                    } catch {
                      // Storage may be disabled. Keep the setting for this editor.
                    }
                  }}
                />
                AI 뜻 자동 채우기
              </label>
              {needsMeaning && (
                <button type="button" className="textbtn" disabled={locked}
                  onClick={() => generate(true)}>
                  {lookingUp ? "찾는 중…" : "뜻 찾기"}
                </button>
              )}
            </div>
            <p className="muted text-sm" aria-live="polite">
              {aiMeaning ? "AI가 채운 뜻을 저장 전에 확인해 주세요." :
                "뜻 찾기는 단어와 영어 예문을 Ollama Cloud로 보내고 1회분을 사용해요. 자동 채우기를 켜면 이 탭에서 빈 뜻을 찾아요."}
            </p>
          </div>
        )}
        {suggestion && (
          <div className="row suggestion">
            <span>
              {fields.exampleEn === undefined
                ? `학습 자료 예문 ${index + 1} / ${suggestions.length}`
                : `학습 자료 예문 ${suggestions.length}개`}
            </span>
            {(suggestions.length > 1 || fields.exampleEn !== undefined) && (
              <button
                type="button"
                className="textbtn"
                disabled={locked}
                onClick={() => {
                  if (fields.exampleEn === undefined)
                    setIndex((index + 1) % suggestions.length);
                  setFields(
                    fields.meaningKo === undefined
                      ? {}
                      : { meaningKo: fields.meaningKo },
                  );
                  setGenerated(null);
                  setError("");
                }}
              >
                {fields.exampleEn !== undefined ? "불러오기" : "다음 예문"}{" "}
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}
        <label>
          영어 예문 <span>선택</span>
          <textarea
            lang="en"
            rows={2}
            maxLength={noteLimits.sentence}
            disabled={locked}
            value={exampleEn}
            placeholder="직접 입력하거나 예문을 생성하세요"
            onChange={(e) =>
              setFields({
                ...fields,
                exampleEn: e.target.value,
                translationKo: e.target.value ? translationKo : "",
              })
            }
          />
        </label>
        <label>
          한국어 해석 <span>선택</span>
          <textarea
            rows={2}
            maxLength={noteLimits.sentence}
            disabled={locked}
            value={translationKo}
            placeholder="예문 전체의 뜻"
            onChange={(e) =>
              setFields({ ...fields, translationKo: e.target.value })
            }
          />
        </label>
        {user ? (
          <div>
            <button
              type="button"
              className="generate-example"
              disabled={!input.success || duplicate || locked}
              onClick={() => generate()}
            >
              <Sparkles size={17} />
              {generating
                ? "예문 생성·검수 중…"
                : generated
                  ? "다시 생성"
                  : "AI 예문 생성"}
            </button>
            <p className="muted text-sm" aria-live="polite">
              {review && !generating ? (
                <>
                  {review.changed.length
                    ? `AI 검수로 ${review.changed.map((field) => fieldLabels[field]).join("·")} 수정 완료`
                    : "AI 검수 완료"}
                  {" · 저장 전 확인해 주세요."}
                  <br />
                  {review.styleOnly ? "유형만 참고" : "문맥 참고"} ·{" "}
                  {review.references.join(" / ")}
                </>
              ) : (
                "단어와 뜻을 Ollama Cloud로 보내 예문을 만들고 검수해요. 키 소유자에게 최대 2회분의 사용료가 부과돼요."
              )}
            </p>
          </div>
        ) : (
          <p className="muted text-sm">
            로그인하면 AI로 예문과 해석을 생성할 수 있어요. 체험 중에는 이
            브라우저에만 저장돼요.
          </p>
        )}
        {(duplicate || invalid || error) && (
          <p className="danger text-sm" role="alert">
            {duplicate
              ? "이미 등록한 단어예요. 모르는 단어 목록에서 수정하세요."
              : invalid
                ? "영문이 포함된 단어나 표현을 100자 이내로 적어 주세요."
                : error}
          </p>
        )}
        <div className="row">
          {original && (
            <button
              type="button"
              className="icon danger"
              aria-label="단어 삭제"
              disabled={locked}
              onClick={() => save(true)}
            >
              <Trash2 size={19} />
            </button>
          )}
          <button
            className="primary"
            disabled={locked || duplicate || !input.success}
          >
            저장
          </button>
        </div>
      </form>
    </Modal>
  );
}

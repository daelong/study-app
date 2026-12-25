"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookPlus, Languages, LoaderCircle, Pencil } from "lucide-react";
import { NoteEditor } from "@/app/words/notes";
import { noteSuggestions } from "@/lib/expressions";
import { mutationHeaders } from "@/lib/cloud";
import { tokens, type TextPick } from "@/lib/text-selection";
import {
  noteLimits,
  translatedText,
  wordKey,
  type WordNote,
} from "@/lib/word-notes";
import { useApp } from "./context";
import { PickText } from "./selectable";
import { Modal, Speak } from "./shared";
import "./text-actions.css";

type Draft = {
  word: string;
  original?: WordNote;
  initialFields: Partial<Omit<WordNote, "word">>;
};

export function TextActions({ children }: { children: ReactNode }) {
  const [pick, setPick] = useState<TextPick>();
  const [draft, setDraft] = useState<Draft>();
  const { notice } = useApp();

  return (
    <PickText.Provider value={pick || draft ? null : setPick}>
      {children}
      {pick && (
        <SelectionMenu
          pick={pick}
          onClose={() => setPick(undefined)}
          onRegister={(data) => {
            setPick(undefined);
            setDraft(data);
          }}
        />
      )}
      {draft && (
        <NoteEditor
          {...draft}
          onClose={() => setDraft(undefined)}
          onSaved={() => {
            setDraft(undefined);
            notice(
              draft.original
                ? "모르는 단어 목록을 변경했어요."
                : "모르는 단어에 등록했어요.",
            );
          }}
        />
      )}
    </PickText.Provider>
  );
}

function SelectionMenu({
  pick,
  onClose,
  onRegister,
}: {
  pick: TextPick;
  onClose: () => void;
  onRegister: (draft: Draft) => void;
}) {
  const { text, start, end, heading, phrase } = pick;
  const { studyWords, account } = useApp();
  const book = account.library.book;
  const suggest = useMemo(
    () => noteSuggestions(studyWords, book),
    [studyWords, book],
  );
  const words = tokens(text);
  const first = words.findIndex((t) => t.start === start);
  const last = words.findIndex((t) => t.end === end);
  const [range, setRange] = useState<[number, number]>([first, last]);
  const [anchor, setAnchor] = useState<number>();
  const [mode, setMode] = useState<"word" | "phrase" | "range" | "all">(
    first === last
      ? "word"
      : first === 0 && last === words.length - 1
        ? "all"
        : "range",
  );
  const selected =
    mode === "all"
      ? text
      : mode === "phrase"
        ? phrase!
        : mode === "word"
          ? words[first].text
          : text.slice(words[range[0]].start, words[range[1]].end);
  const full =
    mode === "all" ||
    (mode === "range" && range[0] === 0 && range[1] === words.length - 1) ||
    words.length === 1;
  const options = [
    ["word", "단어"],
    ...(phrase && tokens(phrase).length > 1 && phrase !== text
      ? [["phrase", "표현"] as const]
      : []),
    ["range", "구간 선택"],
    ["all", heading ? "전체" : "문장 전체"],
  ] as const;

  return (
    <Modal title="영어 선택" onClose={onClose}>
      <div className="text-actions">
        {words.length > 1 && (
          <div className="pick-modes" role="group" aria-label="선택 범위">
            {options.map(([value, label]) => (
              <button
                key={value}
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  setAnchor(undefined);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {mode === "range" && (
          <>
            <p className="text-sm muted" role="status">
              {anchor === undefined
                ? "시작 단어와 끝 단어를 차례로 누르세요."
                : "끝 단어를 누르세요."}
            </p>
            <div
              className="pick-words"
              role="group"
              aria-label="구간의 시작과 끝"
              lang="en"
            >
              {words.map((w, i) => (
                <button
                  key={w.start}
                  aria-pressed={range[0] <= i && i <= range[1]}
                  onClick={() => {
                    if (anchor === undefined) {
                      setRange([i, i]);
                      setAnchor(i);
                    } else {
                      setRange([Math.min(anchor, i), Math.max(anchor, i)]);
                      setAnchor(undefined);
                    }
                  }}
                >
                  {w.text}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="row pick-preview">
          <strong lang="en">{selected}</strong>
          <Speak text={selected} label="선택한 부분 듣기" />
        </div>
        <SelectionActions
          key={selected}
          suggest={suggest}
          pick={pick}
          full={full}
          selected={selected}
          onRegister={onRegister}
        />
      </div>
    </Modal>
  );
}

const errors: Record<string, string> = {
  not_configured:
    "Ollama Cloud API 키가 설정되지 않았어요. 직접 뜻을 입력해 저장할 수 있어요.",
  daily_limit: "오늘의 AI 사용 한도를 다 썼어요. 내일 다시 시도해 주세요.",
  sign_in_required: "로그인 후 다시 시도해 주세요.",
  account_changed: "계정이 변경됐어요. 다시 로그인해 주세요.",
};

function SelectionActions({
  suggest,
  pick,
  selected,
  full,
  onRegister,
}: {
  pick: TextPick;
  selected: string;
  full: boolean;
  suggest: ReturnType<typeof noteSuggestions>;
  onRegister: (draft: Draft) => void;
}) {
  const { account, profile } = useApp();
  const { user } = account.library;
  const key = wordKey(selected);
  const original = profile.settings.wordNotes?.find(
    (n) => wordKey(n.word) === key,
  );
  const local = useMemo(
    () =>
      (full && pick.translation) ||
      (pick.phrase && wordKey(pick.phrase) === key && pick.meaning) ||
      original?.meaningKo ||
      suggest(selected).find((item) => item.meaningKo)?.meaningKo,
    [full, pick, original, key, suggest, selected],
  );
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const canSave = /[a-z]/i.test(selected) && selected.length <= noteLimits.word;
  const canTranslate =
    /[a-z]/i.test(selected) && selected.length <= noteLimits.sentence;

  async function translate() {
    if (local) return setResult(local);
    if (!user || request.current || !canTranslate) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/examples", {
        method: "POST",
        headers: mutationHeaders,
        signal: controller.signal,
        body: JSON.stringify({
          action: "translate",
          text: selected,
          owner: user.id,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          errors[data.error] ??
            "지금은 AI 해석을 받을 수 없어요. 잠시 후 다시 시도해 주세요.",
        );
        return;
      }
      setResult(translatedText.parse(data).translationKo);
    } catch {
      if (!controller.signal.aborted)
        setError("해석을 완료하지 못했어요. 연결을 확인해 주세요.");
    } finally {
      request.current = null;
      setPending(false);
    }
  }

  function register() {
    const initialFields: Draft["initialFields"] = {};
    const meaning = result || local;
    if (meaning && meaning.length <= noteLimits.meaning)
      initialFields.meaningKo = meaning;
    if (
      !pick.heading &&
      !full &&
      !pick.text.includes("___") &&
      pick.text.length <= noteLimits.sentence
    ) {
      initialFields.exampleEn = pick.text;
      initialFields.translationKo =
        pick.translation && pick.translation.length <= noteLimits.sentence
          ? pick.translation
          : "";
    }
    onRegister({ word: selected, original, initialFields });
  }

  return (
    <>
      {result ? (
        <div className="pick-result" role="status">
          <span>{local ? "선택한 부분 해석" : "AI 해석"}</span>
          <p>{result}</p>
        </div>
      ) : local || (user && canTranslate) ? (
        <>
          <button
            className={full && !pick.heading ? "primary" : "secondary"}
            disabled={pending}
            onClick={translate}
          >
            {pending ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Languages />
            )}
            {pending
              ? "해석 중…"
              : local
                ? "선택한 부분 해석"
                : "선택한 부분 AI 해석"}
          </button>
          {!local && (
            <p className="muted text-sm">
              선택한 부분만 Ollama Cloud로 보내요. AI 한도 1회가 차감되며 키
              소유자에게 사용료가 부과돼요.
            </p>
          )}
        </>
      ) : (
        <p className="muted text-sm">
          {!canTranslate
            ? "영어가 포함된 400자 이내 구간을 선택하세요."
            : "이 부분은 학습 자료에 해석이 없어요. 로그인하면 AI로 해석할 수 있어요."}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
      {canSave ? (
        <button
          className={full && !pick.heading && !result ? "secondary" : "primary"}
          onClick={register}
          disabled={pending}
        >
          {original ? <Pencil /> : <BookPlus />}
          {original ? "등록한 단어 수정" : "모르는 단어로 등록"}
        </button>
      ) : (
        <p className="muted text-sm">
          단어 등록은 영어를 포함해 100자 이내로 선택하세요.
        </p>
      )}
    </>
  );
}

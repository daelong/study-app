"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { tokens, type TextPick, type TextSource } from "@/lib/text-selection";

export const PickText = createContext<((pick: TextPick) => void) | null>(null);

// Keep the actual words in the DOM so a touch hits the correct occurrence
// even inside a highlighted expression, across line wraps, or after zooming.
function renderWords(text: string, base = 0) {
  const children: ReactNode[] = [];
  let cursor = 0;
  for (const word of tokens(text)) {
    children.push(text.slice(cursor, word.start));
    children.push(
      <span key={word.start} data-offset={base + word.start}>
        {word.text}
      </span>,
    );
    cursor = word.end;
  }
  return [...children, text.slice(cursor)];
}

type Range = { start: number; end: number };

function renderPassage(text: string, ranges: readonly Range[]) {
  const children: ReactNode[] = [];
  let cursor = 0;
  for (const { start, end } of ranges) {
    children.push(renderWords(text.slice(cursor, start), cursor));
    children.push(<u key={start}>{renderWords(text.slice(start, end), start)}</u>);
    cursor = end;
  }
  return [...children, renderWords(text.slice(cursor), cursor)];
}

export function Selectable({
  nested,
  underline,
  ...source
}: TextSource & { nested?: boolean; underline?: readonly Range[] }) {
  const open = useContext(PickText);
  const { text, phrase } = source;
  const start = source.phraseStart ?? (phrase ? text.indexOf(phrase) : -1);
  const end = start + (phrase?.length ?? 0);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);

  function cancel() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }
  useEffect(() => cancel, [text]);

  function pick(from: number, to: number) {
    const words = tokens(text).filter((w) => w.end > from && w.start < to);
    if (!words.length) return;
    window.getSelection()?.removeAllRanges();
    open?.({
      ...source,
      start: words[0].start,
      end: words[words.length - 1].end,
    });
  }

  return (
    <span
      className="selectable"
      tabIndex={nested ? undefined : 0}
      aria-haspopup={nested ? undefined : "dialog"}
      title="길게 누르거나 드래그해서 등록·해석"
      onPointerDown={(event) => {
        cancel();
        if (!event.isPrimary || event.button !== 0) return;
        const root = event.currentTarget;
        const hit = (event.target as Element).closest<HTMLElement>(
          "[data-offset]",
        );
        const whole = !hit || source.heading;
        const from = whole ? 0 : Number(hit.dataset.offset);
        const to = whole ? text.length : from + 1;
        press.current = {
          x: event.clientX,
          y: event.clientY,
          timer: window.setTimeout(() => {
            cancel();
            if (root.isConnected) pick(from, to);
          }, 450),
        };
      }}
      onPointerMove={(event) => {
        const origin = press.current;
        if (
          origin &&
          Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 10
        )
          cancel();
      }}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onPointerUp={cancel}
      onTouchEnd={(event) => {
        if (open) return;
        // A long press can open a menu button under the finger before release.
        event.preventDefault();
        event.stopPropagation();
      }}
      onContextMenu={(event) => {
        if (press.current || !open) event.preventDefault();
      }}
      onClick={(event) => {
        if (open) return;
        event.preventDefault();
        event.stopPropagation();
      }}
      onMouseUp={(event) => {
        const selection = window.getSelection();
        if (
          !open ||
          event.button !== 0 ||
          !selection?.rangeCount ||
          selection.isCollapsed
        )
          return;
        const range = selection.getRangeAt(0);
        const root = event.currentTarget;
        if (!root.contains(range.commonAncestorContainer)) return;
        const prefix = document.createRange();
        prefix.selectNodeContents(root);
        prefix.setEnd(range.startContainer, range.startOffset);
        const from = prefix.toString().length;
        pick(from, from + range.toString().length);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        pick(0, text.length);
      }}
    >
      {phrase && start >= 0 ? (
        <>
          {renderWords(text.slice(0, start))}
          <mark>{renderWords(text.slice(start, end), start)}</mark>
          {renderWords(text.slice(end), end)}
        </>
      ) : underline?.length ? (
        renderPassage(text, underline)
      ) : (
        renderWords(text)
      )}
    </span>
  );
}

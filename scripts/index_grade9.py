"""Build the server's unordered word lists from the four official English papers.

The hand-written teaching notes in grade9-notes.ts also cover image-only
messages, posters and web pages. Never export the passages or answer choices.
"""
import json
import re
import unicodedata
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "private-source/grade9"
PAPERS = [
    ("2025-08", "2025 국가직 나", 4704),
    ("2025-33", "2025 지방직 B", 4742),
    ("2026-08", "2026 국가직 가", 5993),
    ("2026-33", "2026 지방직 D", 6011),
]
STOP = set("""
the and for are not all that this these those into but was were has had have
can will would could should may might must shall does did from been being
with them when then their there they than its only about what which who why how
you your his her she our any some more most such many much also other very out
""".split())


def answer_key(post, exam):
    with pymupdf.open(SOURCE / f"key-{post}.pdf") as doc:
        text = "".join(p.get_text() for p in doc)
    text = re.sub(r"\s+", "", unicodedata.normalize("NFKC", text))
    year, kind, form = exam.split()
    keys = re.findall(rf"영어{form}([1-4]{{20}})", text)
    if len(keys) != 1 or year not in text or kind[:2] + "공무원" not in text:
        raise ValueError(f"Check the final key for {exam}")
    return keys[0]


def extract(paper, exam):
    # Each page reads down the left column, then down the right.
    blocks = []
    with pymupdf.open(SOURCE / f"{paper}.pdf") as doc:
        year, kind, _ = exam.split()
        if not doc[0].get_text().startswith(f"{year}년도 {kind[:2]}공무원"):
            raise ValueError(f"Unexpected paper for {exam}")
        for page in doc:
            for column in (0, 1):
                for x, y, _, _, text, *rest in page.get_text("blocks"):
                    if y > 45 and (x >= page.rect.width / 2) == column:
                        blocks.append(text.strip())
    text = "\n".join(blocks)
    # Start the two paired passages at their heading, before either question.
    text = re.sub(r"(?m)^\[([68])\s*[∼～]\s*[79]\].*", r"\1.", text)
    parts = re.split(r"(?m)^(\d{1,2})\.(?=\s)", text)
    numbers = list(map(int, parts[1::2]))
    if numbers != [*range(1, 7), 6, 7, 8, 8, *range(9, 21)]:
        raise ValueError(f"Check column order for {exam}: {numbers}")
    terms = {}
    for n, section in zip(numbers, parts[2::2]):
        if n in (7, 9):
            terms[n] = terms[n - 1]
            continue
        if n in terms:
            continue
        # In grammar, insertion and coherence questions the circled numbers
        # are inline markers, not a separate block of alternatives.
        inline = {12, 13} if paper == "2025-08" else {13, 14}
        if n in inline or "흐름상" in section or "들어갈 위치" in section:
            body = section
        else:
            body = re.split(r"(?m)^①", section)[0]
        body = re.sub(r"\S+@\S+", "", body)
        words = set(re.findall(r"[a-z]{3,}", body.lower())) - STOP
        terms[n] = " ".join(sorted(words))
    return list(terms.values())


if __name__ == "__main__":
    index = {
        exam: {"answers": answer_key(post, exam), "terms": extract(paper, exam)}
        for paper, exam, post in PAPERS
    }
    (ROOT / "lib/server/grade9-terms.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

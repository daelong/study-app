"""Convert the local 2027 Flexcil edition. No network or OCR."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sys

import pymupdf

CATEGORIES = [(10, "다의어·문법 결합 집중"), (60, "독해 필수 기본 어휘"),
              (110, "독해 심화·주제별 어휘"), (135, "실무·행정·생활 영어"),
              (150, "필수 구동사·숙어·연결 표현")]
HANGUL = re.compile("[가-힣]")
LATIN = re.compile("[a-zA-Z]")


def check(valid, message):
    if not valid:
        raise ValueError(message)


def split(value, separator):
    return [part.strip() for part in value.split(separator)] if value else []


def body(page, number, report):
    # Read in the PDF's original drawing order. Font size distinguishes labels
    # from ordinary words (notably the Korean noun that also means translation).
    text = page.get_text().split("2027 대비")[0]
    category = text.splitlines()[0]
    day = int(re.search(r"DAY (\d{3})\s+\|", text)[1])
    check(next(c for end, c in CATEGORIES if day <= end) == category, f"category p{number}")
    rows = {}
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                key = int(span["origin"][0]), round(10 * span["size"])
                value = span["text"].strip()
                if key == (44, 80):
                    check(value not in rows, f"duplicate {value}")
                    current = rows[value] = {}
                    field = None
                elif key in ((75, 150), (75, 90), (75, 88), (75, 85)):
                    current[{150: "word", 90: "pos", 88: "ipa", 85: "badge"}[key[1]]] = value
                elif key == (312, 120):
                    current.setdefault("meaning", []).append(value)
                elif key == (312, 90):
                    field = value
                    check(field not in current, f"repeated {field} p{number}")
                    current[field] = []
                elif key == (342, 100):
                    current[field].append(value)

    natural = re.split(r"(?m)^(?=\d{4} (?!-))", text)[1:]
    check(len(rows) == len(natural), f"row count p{number}")
    for (wid, row), source in zip(rows.items(), natural):
        report["checkingId"] = wid
        detailed = "예문" in row
        fields = (["문법", "연계", "예문", "해석"] if detailed else
                  (["같이"] if "같이" in row else []) + ["용례"])
        expected = [wid + " " + row["word"], row["pos"]]
        expected += [row[k] for k in ("ipa", "badge") if k in row]
        expected.extend(row["meaning"])
        for key in fields:
            check(row[key], f"empty {key}")
            expected.extend([key, *row[key]])
        # Independent linear text comparison covers every line of all 3,000 rows.
        check(source.strip().splitlines() == expected, f"text mismatch {wid} p{number}")
        if any(isinstance(v, list) and len(v) > 1 for v in row.values()):
            report["wrappedIds"].append(wid)
        badge = row.get("badge", "")
        if badge == "상세":
            report["detailLabels"] += 1
            check(detailed, f"detail {wid}")
        elif badge:
            check(re.fullmatch(r"[국지]\d\d-\d\d(?:/\d\d)?(?:, [국지]\d\d-\d\d(?:/\d\d)?)*", badge),
                  f"unknown badge {wid}")
        data = {k: " ".join(v) for k, v in row.items() if isinstance(v, list)}
        check(LATIN.search(row["word"]) and HANGUL.search(data["meaning"]) and
              LATIN.search(data.get("예문") or data.get("용례")) and "�" not in source, f"content {wid}")
        check(not detailed or HANGUL.search(data["해석"]), f"translation {wid}")
        check(day == (int(wid)-1)//20+1, f"DAY {wid}")
        yield dict(id=wid, day=day, category=category, word=row["word"],
                   partsOfSpeech=split(row["pos"].rstrip(" *"), ","),
                   posInferred=row["pos"].endswith("*"), ipa=row.get("ipa"),
                   meaningsKo=split(data["meaning"], ";"), exampleEn=data.get("예문"),
                   translationKo=data.get("해석"), usage=data.get("용례"),
                   patterns=split(data.get("문법"), " / "),
                   related=split(data.get("연계"), ";") or split(data.get("같이"), " / "),
                   examRefs=split(badge, ",") if badge != "상세" else [], senses=[],
                   detailed=detailed, sourcePage=number, supplementalPage=None)


def supplement(page, number, index, report):
    text = page.get_text().split("뜻별 예문 보충  ·")[0]
    sections = re.split(r"(?m)^(?=\d{4}\s+·\s+DAY)", text)[1:]
    check(len(sections) == 3, f"supplements p{number}")
    for section in sections:
        title, word, link, rest = section.split("\n", 3)
        wid, _, _, day = title.split()
        report["checkingId"] = wid
        item = index.get(wid)
        check(item and not item["senses"] and word == item["word"] and
              int(day) == item["day"] and link == f'본문 {item["sourcePage"]}쪽으로 이동',
              f"supplement link {wid}")
        item["supplementalPage"] = number
        lines = rest.strip().splitlines()
        check(lines and len(lines) % 3 == 0, f"sense structure {wid}")
        for i in range(0, len(lines), 3):
            title, example, translation = lines[i:i+3]
            order, meaning = title.split(". ", 1)
            check(int(order) == i//3+1 and HANGUL.search(meaning) and LATIN.search(example)
                  and HANGUL.search(translation), f"sense {wid}")
            item["senses"].append(dict(meaningKo=meaning, exampleEn=example, translationKo=translation))


def extract(doc, report):
    check(len(doc) == 864, "Expected 864 pages")
    words = [w for n in range(11, 418) for w in body(doc[n-1], n, report)]
    ids = Counter(w["id"] for w in words)
    expected = [f"{i:04d}" for i in range(1, 3001)]
    days = Counter(w["day"] for w in words)
    report.update(words=len(words), missingIds=sorted(set(expected)-ids.keys()),
                  duplicateIds=[k for k, v in ids.items() if v > 1], days=len(days),
                  perDay=days, comparedRows=len(words))
    check(list(ids) == expected and len(words) == 3000 and
          len(days) == 150 and set(days.values()) == {20}, "ID or DAY sequence")
    index = {w["id"]: w for w in words}
    for n in range(418, 438):
        supplement(doc[n-1], n, index, report)
    report.update(supplemented=sum(bool(w["senses"]) for w in words),
                  senses=sum(len(w["senses"]) for w in words),
                  detailed=sum(w["detailed"] for w in words),
                  examMarked=sum(bool(w["examRefs"]) for w in words),
                  detailedWithExam=sum(w["detailed"] and bool(w["examRefs"]) for w in words),
                  inferredPos=sum(w["posInferred"] for w in words),
                  missingIPA=sum(not w["ipa"] for w in words),
                  usageOnly=sum(bool(w["usage"]) for w in words),
                  withoutExampleOrUsage=[w["id"] for w in words if not w["exampleEn"] and not w["usage"]])
    report.pop("checkingId")
    check((report["supplemented"], report["detailed"], report["examMarked"]) == (60, 448, 199),
          "Cover counts differ, check source edition")
    sha = report["sourceSha256"]
    return dict(schemaVersion=1, datasetId=f"voca-{sha}", title="2027 9급 영어 VOCA 핵심 3000",
                sourceSha256=sha, words=words)


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser()
    for key in ("input", "output", "report"):
        parser.add_argument("--" + key, type=Path, required=True)
    args = parser.parse_args()
    if len({path.resolve() for path in vars(args).values()}) != 3 or any(
            p.suffix.lower() != ".json" for p in (args.output, args.report)):
        parser.error("Choose distinct source, JSON output and JSON report paths")
    report = dict(schemaVersion=1, validatedAt=datetime.now(timezone.utc).isoformat(),
                  valid=False, errors=[], wrappedIds=[], detailLabels=0)
    try:
        report["sourceSha256"] = hashlib.sha256(args.input.read_bytes()).hexdigest()
        with pymupdf.open(args.input) as doc:
            result = extract(doc, report)
        save(args.output, result)
        report["valid"] = True
    except Exception as exc:
        report["errors"].append(f"{type(exc).__name__}: {exc}")
    save(args.report, report)
    print({k: v for k, v in report.items() if k not in ("perDay", "wrappedIds")})
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())

"""Check the course file, server traces and private output exclusions."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

required = {
    "private-source/", "private-output/", "*.pdf", "*.backup.json",
    "*.vocab.json", "voca3000.json", "validation-report.json",
    ".venv/", "__pycache__/", ".env*", "!.env.example",
    "tmp/", "test-results/", "playwright-report/", "*.log",
}
errors = []
for config in (".gitignore", ".vercelignore"):
    missing = required.difference(Path(config).read_text().splitlines())
    if missing:
        errors.append(f"{config} missing {sorted(missing)}")

tracked = subprocess.check_output(
    ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"]
).decode().split("\0")
files = [Path(name) for name in tracked if name and Path(name).is_file()]
for name in ("static", "server"):
    directory = Path(".next", name)
    if not directory.is_dir():
        sys.exit("Run npm run build first")
    files.extend(f for f in directory.rglob("*") if f.is_file())
files.extend(Path(".next").glob("*.nft.json"))

course = Path("lib/server/words.json")
if course not in files:
    sys.exit("Missing server course file in Git sources")
data = json.loads(course.read_text(encoding="utf-8"))
identity = [data[key] for key in ("schemaVersion", "datasetId", "sourceSha256")]
key = sha256(json.dumps(identity, separators=(",", ":")).encode()).hexdigest()
order = json.loads(Path("lib/grade9-order.json").read_text(encoding="utf-8"))
if key != order["bookKey"] or len(data["words"]) != 3000:
    errors.append("Unexpected course key or word count")
expected = {Path(".next/server/app/api", api, "route.js.nft.json") for api in ("account", "books")}
traces = set()
markers = [data["sourceSha256"].encode()]
# Short idioms also occur in independent reading exercises.
for start in range(0, len(data["words"]), 100):
    examples = (w["exampleEn"] or w["usage"] for w in data["words"][start:start + 100])
    markers.append(max(examples, key=len).encode())
for path in files:
    if path == course:
        continue
    if any(path.match(pattern) for pattern in
           ("*.pdf", "*.backup.json", "*.vocab.json", "*.log", "voca3000.json", "validation-report.json")) or \
            set(path.parts).intersection({"private-source", "private-output", "tmp", "test-results", "playwright-report", ".venv"}):
        errors.append(f"Private path: {path}")
        continue
    content = path.read_bytes()
    if path.name.endswith(".nft.json") and b"words.json" in content:
        if any((path.parent / dep).resolve() == course.resolve()
               for dep in json.loads(content)["files"] if dep.endswith("words.json")):
            traces.add(path)
    if path.name.endswith(".nft.json") and any(directory in content for directory in
                                               (b"private-source/", b"private-output/", b".pdf", b".backup.json")):
        errors.append(f"Unexpected traced dependency: {path}")
    if content.startswith(b"%PDF-") or any(term in content for term in markers):
        errors.append(f"Possible private content: {path}")
if traces != expected:
    errors.append(f"Unexpected server course traces: {traces}")
if errors:
    sys.exit("\n".join(errors))
print(f"OK: ignore rules, {len(files)} candidate source/build files, {len(markers)} private markers")

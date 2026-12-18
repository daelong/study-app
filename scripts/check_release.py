"""Local preflight for the app and the two private output files."""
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
files = [Path(name) for name in tracked if name]
for name in ("static", "server"):
    directory = Path(".next", name)
    if not directory.is_dir():
        sys.exit("Run npm run build first")
    files.extend(f for f in directory.rglob("*") if f.is_file())
files.extend(Path(".next").glob("*.nft.json"))

# Check content too, so renaming a complete dataset will not bypass the check.
private = Path("private-output/voca3000.json")
markers = []
if private.is_file():
    data = json.loads(private.read_text())
    markers = [data["sourceSha256"].encode()]
    for word in data["words"][::100]:
        markers.append((word["exampleEn"] or word["usage"]).encode())
for path in files:
    if any(path.match(pattern) for pattern in
           ("*.pdf", "*.backup.json", "*.vocab.json", "*.log", "voca3000.json", "validation-report.json")) or \
            set(path.parts).intersection({"private-source", "private-output", "tmp", "test-results", "playwright-report", ".venv"}):
        errors.append(f"Private path: {path}")
        continue
    content = path.read_bytes()
    if path.name.endswith(".nft.json") and any(directory in content for directory in
                                               (b"private-source/", b"private-output/", b".pdf", b".backup.json")):
        errors.append(f"Unexpected traced dependency: {path}")
    if content.startswith(b"%PDF-") or any(term in content for term in markers):
        errors.append(f"Possible private content: {path}")
if errors:
    sys.exit("\n".join(errors))
print(f"OK: ignore rules, {len(files)} candidate source/build files, {len(markers)} private markers")

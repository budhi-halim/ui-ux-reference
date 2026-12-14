#!/usr/bin/env python3
"""Prepare a reviewed static-reference export and an integrity-checked GitHub import.

This script does not contact GitHub, push commits, or change its source tree.
The import branch receives only .bootstrap/ and its workflow. The workflow
verifies a reviewed archive, then commits the ordinary source files to master.
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tarfile


SOURCE_ROOTS = (
    "dist", "docs", "reference-source", "reference-evidence", "scripts", "tests",
    "README.md", "package.json", ".gitignore",
)
OMIT_PARTS = {".git", ".openai", ".bootstrap", "node_modules", "__pycache__", "artifacts"}
OMIT_SUFFIXES = {".pyc", ".pyo", ".tmp", ".temp", ".bak", ".swp", ".swo"}
PRIVATE_NAMES = {".env", "credentials.json", "credential.json", "tokens.json", "token.json", "id_rsa", "id_ed25519"}
MARKER = ".prepared-reference-export"
PUBLIC_MANIFEST = "docs/publication-manifest.json"
IMMUTABLE_PREFIXES = (
    "reference-source/", "reference-evidence/", "dist/approved/", "dist/assets/",
    "dist/reference/evidence/", "dist/reference/vector-assets/",
)


def is_immutable_payload(name: str) -> bool:
    if name == "dist/reference/evidence/revision-verification.json" or name.startswith("dist/reference/vector-assets/primitives/"):
        return False
    return name.startswith(IMMUTABLE_PREFIXES) or (
        name.startswith("dist/reference/precision-") and "-assets/" in name
        and not name.startswith("dist/reference/precision-sort-assets/")
    )


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def file_sha(path: Path) -> str:
    result = hashlib.sha256()
    with path.open("rb") as reader:
        for block in iter(lambda: reader.read(1024 * 1024), b""):
            result.update(block)
    return result.hexdigest()


def write(path: Path, data: str | bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data.encode("utf-8") if isinstance(data, str) else data)


def json_text(value: object) -> str:
    return json.dumps(value, indent=2, ensure_ascii=False) + "\n"


def git_value(source: Path, *args: str) -> str:
    return subprocess.check_output(["git", "-C", str(source), *args], text=True).strip()


def clean_owned_destination(path: Path) -> None:
    if path.exists():
        if not (path / MARKER).is_file():
            raise ValueError(f"Refusing to replace a directory without {MARKER}: {path}")
        shutil.rmtree(path)
    path.mkdir(parents=True)
    write(path / MARKER, "Generated only by prepare_github_reference_export.py\n")


def source_files(source: Path) -> tuple[list[Path], list[str]]:
    result = []
    omitted = []
    for root in SOURCE_ROOTS:
        path = source / root
        if not path.exists():
            raise ValueError(f"Required source entry is absent: {root}")
        candidates = [path] if path.is_file() else path.rglob("*")
        for candidate in candidates:
            if candidate.is_symlink():
                raise ValueError(f"Symlink requires explicit review: {candidate.relative_to(source)}")
            if not candidate.is_file():
                continue
            relative = candidate.relative_to(source)
            if any(part in OMIT_PARTS for part in relative.parts) or candidate.suffix.lower() in OMIT_SUFFIXES:
                omitted.append(relative.as_posix())
                continue
            if candidate.name.lower() in PRIVATE_NAMES or candidate.name.startswith(".env."):
                raise ValueError(f"Private-looking source file requires review: {relative}")
            result.append(candidate)
    return sorted(result), sorted(omitted)


def root_html() -> str:
    return '''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sweet Times UI / UX Reference</title>
  <meta name="color-scheme" content="light dark">
  <meta http-equiv="refresh" content="0; url=./dist/">
  <script>
    const destination = new URL('./dist/', location.href);
    destination.search = location.search;
    destination.hash = location.hash;
    location.replace(destination.href);
  </script>
</head>
<body>
  <p><a href="./dist/">Open the Sweet Times demo and UI reference</a></p>
  <p><a href="./dist/reference/">Open the standalone UI reference</a></p>
</body>
</html>
'''


def readme(existing: str, site_url: str) -> str:
    return f'''{existing.rstrip() or '# ui-ux-reference'}

Sweet Times ERP UI / UX reference, published as ordinary source files on `master`.
The native reference, adapted ERP library, notification examples, general loading
examples, approved comparison, evidence, and source extraction are included.

## Start here

- [Live GitHub Pages demo](https://budhi-halim.github.io/ui-ux-reference/)
- [Standalone reference](https://budhi-halim.github.io/ui-ux-reference/dist/reference/)
- [ChatGPT Site]({site_url})
- [Current Codex handoff and all accumulated decisions](docs/CODEX_HANDOFF.txt)
- [Repository instructions](AGENTS.md)
- [Reference-specific instructions](dist/reference/AGENTS.md)
- [Current reference documentation](dist/reference/README.md)
- [GitHub Pages and local development](docs/GITHUB_PAGES.md)

Read the current handoff before historical documents. Later explicit user choices
supersede earlier comparisons. Endfield is a reference source; do not name the
production ERP design or a user-facing production design option “Endfield”.

## Repository map

| Path | Purpose |
| --- | --- |
| `dist/` | Deployable static application with the ERP and reference tabs |
| `dist/approved/` | Previously approved demo for comparison |
| `dist/reference/` | Native reference, adapted examples, evidence readers, icons and loading examples |
| `reference-source/` | Original decoded source bytes used by the evidence index |
| `reference-evidence/` | Original larger evidence documents |
| `docs/` | Current handoff, findings, decisions and historical investigations |
| `scripts/` | Reproducible extraction, reconstruction, validation and packaging tools |
| `tests/` | Existing behavior and contract tests |

The application uses browser-local fixtures. The published repository does not
contain a browser profile, transaction storage, deployment credentials, or the
private Sites checkout metadata.

## Run locally

From the repository root:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. The static application lives under `dist/` and the
root entry preserves the query string and fragment when redirecting there.

Run the existing test suite with:

```sh
npm test
```

No bundler or package installation is required for serving this checked-in demo.
See [the deployment guide](docs/GITHUB_PAGES.md) for reference-kit rebuilding.

## Evidence and history

Use `dist/reference/evidence/source-index.json` and
`dist/reference/evidence/frame-index.json` for the current evidence inventory.
Source-derived, video-estimated, and ERP-adapted values must remain distinguishable.
Evidence totals are not claims that every game feature is reproduced.

The previous Site root README is preserved unchanged as
[SITE_DEVELOPMENT_HISTORY.md](docs/SITE_DEVELOPMENT_HISTORY.md). Its historical
counts and experiments do not override the current handoff.

The publication file manifest is [docs/publication-manifest.json](docs/publication-manifest.json).
It records file sizes and SHA-256 hashes for this reviewed export. Regenerate it
when preparing a new formal export; ordinary development commits may naturally
change files after the recorded snapshot.
'''


ROOT_AGENTS = '''# Sweet Times UI / UX reference repository

Read `docs/CODEX_HANDOFF.txt` first. It contains the current user decisions and the
accumulated implementation requirements. Then read `dist/reference/AGENTS.md`
before changing reference or adapted-library code.

The product is Sweet Times ERP. Endfield is the visual and interaction reference,
not the production design's name. Do not expose “Endfield” as an ERP theme or
design-option name. Historical/source-reference labels may identify the source.

Follow source ownership and exact source values first, the supplied footage next,
and an explicitly identified ERP adaptation only when neither establishes the
answer. Do not treat a historical approximation as a verified source value.

Make shared-component fixes at their shared implementation and verify every
affected context. Preserve existing workflows, responsive behavior, theme and
motion support, accessibility semantics, and approved layout-stability rules.

The repository is a static demo and reference, not a live ERP data backend. Keep
reference fixtures isolated. Do not add credentials, browser storage snapshots,
private Sites metadata, or user-local transaction data to the repository.

`docs/SITE_DEVELOPMENT_HISTORY.md` is preserved history. The current handoff and
later explicit user feedback take precedence over old comparisons or counts.
'''


PAGES_GUIDE = '''# GitHub Pages and local development

GitHub Pages is configured by the owner to deploy `master` from the repository
root. Keep that setting. The root `.nojekyll` requests direct static-file serving.
The root `index.html` sends visitors to `dist/`, preserving the query and fragment.

All runtime files remain together under `dist/`. Keeping the source layout intact
also preserves the existing relative paths used by the tests and packaging tools.
The approved comparison entries use relative `../../comparison/` links so they
work under `/ui-ux-reference/` as well as on a root-domain static host.

## Local commands

```sh
python3 -m http.server 8000
npm test
```

Open `http://localhost:8000/`, or `http://localhost:8000/dist/reference/` for the
standalone reference. The application is checked-in HTML, CSS and JavaScript.

## Portable reference-kit download

The runtime download chunks and their manifest are already included in
`dist/reference/reference-kit/`. After changing files that the kit packages, run:

```sh
python3 scripts/package-reference-kit.py
```

This regenerates the hosted download parts and writes a local ZIP under the
ignored `artifacts/` folder. Include the changed hosted parts in the same commit
as the changed source. Do not commit the redundant local ZIP.

The original evidence bytes are in `reference-source/` and `reference-evidence/`.
The hosted evidence reader also has compressed transport copies. Preserve the
source indexes, checksums, and original IDs; do not reformat original game data.

## Formal export tool

`scripts/prepare-github-export.py` prepares a sanitized export and an optional
integrity-checked import transport. It does not push to GitHub. Its transport
workflow is only an initial-publication mechanism for a large existing source
tree; ordinary future commits should edit these normal checked-in files directly.
'''


UNPACK_SCRIPT = r'''#!/usr/bin/env python3
"""Validate the reviewed transport and extract only its listed ordinary files."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import tarfile

ALLOWED_ROOTS = {"dist", "docs", "reference-source", "reference-evidence", "scripts", "tests"}
ALLOWED_FILES = {"README.md", "AGENTS.md", "index.html", ".nojekyll", ".gitignore", "package.json"}
FORBIDDEN_PARTS = {".git", ".openai", ".bootstrap", ".github", "node_modules", "__pycache__", "artifacts"}
MANIFEST = "docs/publication-manifest.json"

def sha_file(path):
    value = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            value.update(block)
    return value.hexdigest()

def safe_name(name):
    parsed = PurePosixPath(name)
    if parsed.is_absolute() or not parsed.parts or ".." in parsed.parts or "\\" in name or str(parsed) != name:
        raise ValueError("Unsafe archive path")
    if any(part in FORBIDDEN_PARTS for part in parsed.parts):
        raise ValueError("Private or bootstrap path in publication")
    if parsed.parts[0] not in ALLOWED_ROOTS and name not in ALLOWED_FILES:
        raise ValueError("Unapproved publication root: " + name)
    return parsed

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--destination", type=Path, required=True)
    args = parser.parse_args()
    metadata = json.loads(args.manifest.read_text())
    if metadata["schemaVersion"] != 2 or metadata["repository"] != "budhi-halim/ui-ux-reference":
        raise ValueError("Unexpected transport identity")
    destination = args.destination.resolve()
    if destination.exists():
        raise ValueError("Extraction destination must be new")
    destination.mkdir(parents=True)
    extracted = set()
    extracted_bytes = 0
    archive_names = set()
    for bundle in metadata["archives"]:
        key = bundle["name"]
        if key not in {"immutable", "mutable"} or key in archive_names:
            raise ValueError("Unexpected archive group")
        archive_names.add(key)
        archive = destination.parent / ("reviewed-reference-" + key + ".tar.gz")
        total = 0
        with archive.open("wb") as output:
            for part in bundle["parts"]:
                if Path(part["path"]).name != part["path"] or not part["path"].startswith("part-"):
                    raise ValueError("Unsafe chunk path")
                source = args.manifest.parent / part["path"]
                if source.stat().st_size != part["bytes"] or sha_file(source) != part["sha256"]:
                    raise ValueError("Chunk integrity mismatch: " + part["path"])
                with source.open("rb") as input_file:
                    shutil.copyfileobj(input_file, output)
                total += part["bytes"]
        if total != bundle["archiveBytes"] or sha_file(archive) != bundle["archiveSha256"]:
            raise ValueError("Archive integrity mismatch")
        bundle_files = 0
        bundle_bytes = 0
        with tarfile.open(archive, "r:gz") as package:
            for member in package:
                name = member.name
                safe_name(name)
                if not member.isfile() or name in extracted:
                    raise ValueError("Only unique ordinary files may be published")
                extracted_bytes += member.size
                bundle_bytes += member.size
                bundle_files += 1
                if extracted_bytes > metadata["uncompressedBytes"]:
                    raise ValueError("Archive exceeds reviewed byte count")
                target = destination / name
                target.parent.mkdir(parents=True, exist_ok=True)
                source = package.extractfile(member)
                if source is None:
                    raise ValueError("Missing archive file")
                with source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)
                target.chmod(0o755 if member.mode & 0o111 else 0o644)
                extracted.add(name)
        if bundle_files != bundle["fileCount"] or bundle_bytes != bundle["uncompressedBytes"]:
            raise ValueError("Archive group count mismatch")
    if len(extracted) != metadata["fileCount"] or extracted_bytes != metadata["uncompressedBytes"]:
        raise ValueError("Archive file or byte count mismatch")
    manifest_path = destination / MANIFEST
    if sha_file(manifest_path) != metadata["publicationManifestSha256"]:
        raise ValueError("Publication manifest mismatch")
    publication = json.loads(manifest_path.read_text())
    expected = set(publication["files"]) | {MANIFEST}
    if extracted != expected:
        raise ValueError("Archive file list differs from reviewed publication manifest")
    for name, info in publication["files"].items():
        path = destination / name
        if path.stat().st_size != info["bytes"] or sha_file(path) != info["sha256"]:
            raise ValueError("Publication file differs: " + name)
    print(json.dumps({"verifiedFiles": len(extracted), "verifiedBytes": extracted_bytes,
                      "archives": [{"name": item["name"], "sha256": item["archiveSha256"]}
                                   for item in metadata["archives"]]}, indent=2))

if __name__ == "__main__":
    main()
'''


WORKFLOW = '''name: Import reviewed Sweet Times reference

on:
  push:
    branches: ["@@BRANCH@@"]
    paths:
      - ".bootstrap/**"
      - ".github/workflows/import-reviewed-reference.yml"
  workflow_dispatch:

permissions:
  contents: write
  pages: write

concurrency:
  group: reviewed-reference-master-import
  cancel-in-progress: false

jobs:
  import:
    if: github.repository == 'budhi-halim/ui-ux-reference' && github.ref == 'refs/heads/@@BRANCH@@'
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - name: Read the reviewed import branch
        uses: actions/checkout@v4
        with:
          ref: ${{ github.sha }}
          fetch-depth: 1
          persist-credentials: false

      - name: Verify all archive and publication hashes
        run: >-
          python3 .bootstrap/unpack_reviewed_export.py
          --manifest .bootstrap/transport-manifest.json
          --destination "$RUNNER_TEMP/reviewed-reference"

      - name: Commit ordinary source files to the expected master
        id: publish
        env:
          GH_TOKEN: ${{ github.token }}
          EXPECTED_MASTER: "@@MASTER@@"
        shell: bash
        run: |
          set -euo pipefail
          git fetch --no-tags origin refs/heads/master:refs/remotes/origin/master
          actual_master=$(git rev-parse refs/remotes/origin/master)
          if [ "$actual_master" != "$EXPECTED_MASTER" ]; then
            echo "Master changed after export review; refusing to overwrite it."
            exit 1
          fi
          publish_directory="$RUNNER_TEMP/reference-master"
          git worktree add --detach "$publish_directory" "$EXPECTED_MASTER"
          cp -a "$RUNNER_TEMP/reviewed-reference/." "$publish_directory/"
          cd "$publish_directory"
          git config user.name 'github-actions[bot]'
          git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
          git add --all
          git commit -m 'Publish reviewed Sweet Times UI reference, revision 12'
          gh auth setup-git
          git push origin HEAD:refs/heads/master
          published_commit=$(git rev-parse HEAD)
          echo "commit=$published_commit" >> "$GITHUB_OUTPUT"
          echo "Published normal source files at $published_commit" >> "$GITHUB_STEP_SUMMARY"

      - name: Request the existing branch-based GitHub Pages build
        env:
          GH_TOKEN: ${{ github.token }}
        shell: bash
        run: |
          set -euo pipefail
          gh api --method POST "repos/$GITHUB_REPOSITORY/pages/builds"
          echo 'Requested Pages build using the existing master publishing setting.' >> "$GITHUB_STEP_SUMMARY"
'''


def prepare(args: argparse.Namespace) -> dict[str, object]:
    source = args.source.resolve()
    output = args.output.resolve()
    transport = args.transport.resolve()
    if source == output or source in output.parents or source == transport or source in transport.parents:
        raise ValueError("Export and transport must be outside the source checkout")
    if output == transport or output in transport.parents or transport in output.parents:
        raise ValueError("Export and transport must be separate directories")
    if not re.fullmatch(r"[0-9a-f]{40}", args.expected_master):
        raise ValueError("Expected master must be the reviewed 40-character commit SHA")
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._/-]*", args.branch) or ".." in args.branch:
        raise ValueError("Invalid import branch")
    clean_owned_destination(output)
    clean_owned_destination(transport)
    inputs, omitted = source_files(source)
    initial_source_hashes = {}
    for path in inputs:
        relative = path.relative_to(source)
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
        target.chmod(0o755 if path.stat().st_mode & 0o111 else 0o644)
        initial_source_hashes[relative.as_posix()] = file_sha(target)

    corrections = []
    for name in ("dist/approved/index.html", "dist/approved/demo/index.html"):
        path = output / name
        original = path.read_bytes()
        changed = original.replace(b'"/comparison/version-switch.css"', b'"../../comparison/version-switch.css"')
        changed = changed.replace(b'"/comparison/version-switch.js"', b'"../../comparison/version-switch.js"')
        if changed != original:
            path.write_bytes(changed)
            corrections.append({"path": name, "sourceSha256": sha(original), "exportSha256": sha(changed),
                                "reason": "Make approved-comparison links work below the GitHub Pages repository path."})

    existing_readme = args.existing_readme.read_text() if args.existing_readme else "# ui-ux-reference\n"
    history_source = source / "docs/SITE_DEVELOPMENT_HISTORY.md"
    if not history_source.is_file():
        history_source = source / "README.md"
    write(output / "docs/SITE_DEVELOPMENT_HISTORY.md", history_source.read_bytes())
    write(output / "README.md", readme(existing_readme, args.site_url))
    write(output / "AGENTS.md", ROOT_AGENTS)
    write(output / "index.html", root_html())
    write(output / ".nojekyll", b"")
    write(output / "docs/GITHUB_PAGES.md", PAGES_GUIDE)
    write(output / "scripts/prepare-github-export.py", Path(__file__).read_bytes())
    if args.require_handoff and not (output / "docs/CODEX_HANDOFF.txt").is_file():
        raise ValueError("The final export must contain docs/CODEX_HANDOFF.txt")

    files = {}
    for path in sorted(output.rglob("*")):
        if not path.is_file() or path.name == MARKER or path.relative_to(output).as_posix() == PUBLIC_MANIFEST:
            continue
        files[path.relative_to(output).as_posix()] = {"bytes": path.stat().st_size, "sha256": file_sha(path)}
    publication = {
        "schemaVersion": 1,
        "repository": "budhi-halim/ui-ux-reference",
        "edition": "Sweet Times ERP and UI reference, revision 12",
        "sourceBaselineCommit": git_value(source, "rev-parse", "HEAD"),
        "sourceWorktreeChanges": git_value(source, "status", "--porcelain").splitlines(),
        "snapshotNote": "Files are copied from the reviewed worktree, which can include uncommitted final-revision changes.",
        "priorMasterCommit": args.expected_master,
        "exportPathCorrections": corrections,
        "omittedTemporaryPaths": omitted,
        "fileCountExcludingThisManifest": len(files),
        "bytesExcludingThisManifest": sum(item["bytes"] for item in files.values()),
        "files": files,
    }
    write(output / PUBLIC_MANIFEST, json_text(publication))

    archive_paths = [path for path in sorted(output.rglob("*")) if path.is_file() and path.name != MARKER]
    bootstrap = transport / ".bootstrap"
    bootstrap.mkdir()
    bundles = []
    upload_plan = []
    for group in ("immutable", "mutable"):
        grouped_paths = [path for path in archive_paths if is_immutable_payload(path.relative_to(output).as_posix()) == (group == "immutable")]
        archive = transport / ("reviewed-reference-" + group + ".tar.gz")
        with archive.open("wb") as raw, gzip.GzipFile(filename="", mode="wb", compresslevel=9, mtime=0, fileobj=raw) as compressed:
            with tarfile.open(fileobj=compressed, mode="w|") as package:
                for path in grouped_paths:
                    info = tarfile.TarInfo(path.relative_to(output).as_posix())
                    info.size = path.stat().st_size
                    info.mode = 0o755 if path.stat().st_mode & 0o111 else 0o644
                    info.uid = info.gid = info.mtime = 0
                    info.uname = info.gname = ""
                    with path.open("rb") as content:
                        package.addfile(info, content)
        chunks = []
        with archive.open("rb") as reader:
            index = 1
            while data := reader.read(args.chunk_mib * 1024 * 1024):
                name = f"part-{group}-{index:04d}.bin"
                write(bootstrap / name, data)
                git_sha = hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
                part = {"path": name, "bytes": len(data), "sha256": sha(data), "gitBlobSha": git_sha}
                chunks.append(part)
                upload_plan.append({**part, "group": group, "localPath": str(bootstrap / name),
                                    "repositoryPath": ".bootstrap/" + name,
                                    "base64Length": 4 * ((len(data) + 2) // 3)})
                index += 1
        bundles.append({"name": group, "archiveBytes": archive.stat().st_size,
                        "archiveSha256": file_sha(archive),
                        "uncompressedBytes": sum(path.stat().st_size for path in grouped_paths),
                        "fileCount": len(grouped_paths), "parts": chunks})
    manifest = {
        "schemaVersion": 2,
        "repository": "budhi-halim/ui-ux-reference",
        "importBranch": args.branch,
        "expectedMasterCommit": args.expected_master,
        "archiveBytes": sum(bundle["archiveBytes"] for bundle in bundles),
        "uncompressedBytes": sum(path.stat().st_size for path in archive_paths),
        "fileCount": len(archive_paths),
        "publicationManifestSha256": file_sha(output / PUBLIC_MANIFEST),
        "archives": bundles,
    }
    write(bootstrap / "transport-manifest.json", json_text(manifest))
    write(bootstrap / "unpack_reviewed_export.py", UNPACK_SCRIPT)
    workflow = WORKFLOW.replace("@@BRANCH@@", args.branch).replace("@@MASTER@@", args.expected_master)
    write(transport / ".github/workflows/import-reviewed-reference.yml", workflow)

    source_changed = [name for name, checksum in initial_source_hashes.items() if not (source / name).is_file() or file_sha(source / name) != checksum]
    report = {key: value for key, value in manifest.items() if key != "archives"}
    report["archives"] = [{**{key: value for key, value in bundle.items() if key != "parts"}, "chunks": len(bundle["parts"])} for bundle in bundles]
    report.update({"output": str(output), "transport": str(transport), "chunks": len(upload_plan),
                   "maximumChunkBytes": args.chunk_mib * 1024 * 1024,
                   "inputFiles": len(inputs), "sourceChangedDuringExport": source_changed,
                   "handoffPresent": (output / "docs/CODEX_HANDOFF.txt").is_file(),
                   "transportTreeRootsToUpload": [".bootstrap/", ".github/workflows/import-reviewed-reference.yml"],
                   "exportPathCorrections": corrections,
                   "existingRepositoryReadmeProvided": args.existing_readme is not None})
    write(transport / "EXPORT_REPORT.json", json_text(report))
    write(transport / "EXPORT_UPLOAD_PLAN.json", json_text(upload_plan))
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--transport", required=True, type=Path)
    parser.add_argument("--expected-master", default="7a121ee6c9919cf43ddb7d8c7de0acd8e881ad0d")
    parser.add_argument("--branch", default="reference-import-r12")
    parser.add_argument("--chunk-mib", type=int, choices=range(1, 17), default=2)
    parser.add_argument("--existing-readme", type=Path)
    parser.add_argument("--site-url", default="https://sweet-times-endfield-erp.halimbudhiarto.chatgpt.site")
    parser.add_argument("--require-handoff", action="store_true")
    args = parser.parse_args()
    print(json_text(prepare(args)))


if __name__ == "__main__":
    main()

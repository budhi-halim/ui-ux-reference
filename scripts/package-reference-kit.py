#!/usr/bin/env python3
"""Build and validate the portable Endfield reference kit without a build step.

Only the explicit runtime/evidence dependency set is shipped. ZIP timestamps,
permissions, entry order and compression settings are fixed for reproducibility.
"""

from __future__ import annotations

import argparse
import hashlib
from html.parser import HTMLParser
import io
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import sys
import struct
from urllib.parse import unquote, urlsplit
import zipfile


REPO = Path(__file__).resolve().parents[1]
ARCHIVE = REPO / "artifacts/endfield-reference-kit.zip"
PARTS_DIR = REPO / "dist/reference/reference-kit"
PART_BYTES = 16 * 1024 * 1024
TREE_PATHS = (
    "dist/reference",
    "dist/assets/fonts",
    "dist/assets/native-ui",
    "dist/demo/source-assets",
)
FILE_PATHS = (
    "dist/assets/terminal-fonts.css",
    "dist/demo/notifications-core.js",
    "dist/demo/hdr-renderer.js",
    "dist/demo/source-controls.css",
    "dist/demo/source-controls.js",
    "dist/demo/game-dialog.css",
    "dist/demo/search-controls.css",
    "dist/demo/directional-controls.css",
    "docs/reference/README.md",
    "docs/erp-reference-audit-2026-12-10.md",
    "docs/adapted-reference.md",
    "docs/CODEX_HANDOFF.txt",
    "scripts/vectors/curate-erp-icons.py",
    "scripts/vectors/erp-icon-models.json",
    "scripts/vectors/reconstruct-sort-menu-shadow.py",
    "scripts/vectors/reconstruct-sort-capsule-surface.py",
)
ALIASES = {
    "README.md": "dist/reference/README.md",
    "AGENTS.md": "dist/reference/AGENTS.md",
}
EXCLUDED_SUFFIXES = {".zip", ".tmp", ".temp", ".log", ".bak", ".pyc", ".swp", ".swo"}
FORBIDDEN_NAMES = {
    "tokens.json", "token.json", "credentials.json", "credential.json",
    "credentials", "id_rsa", "id_ed25519", "reference-viewport-check.html",
}
MANIFEST_NAME = "SHA256SUMS"
STAMP = (1980, 1, 1, 0, 0, 0)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def allowed(path: Path) -> bool:
    relative = path.relative_to(REPO)
    return not (
        any(part.startswith(".") or part == "__pycache__" for part in relative.parts)
        or relative.parts[:3] == ("dist", "reference", "reference-kit")
        or relative.parts[:4] == ("dist", "reference", "evidence", "source")
        or path.suffix.lower() in EXCLUDED_SUFFIXES
        or path.name.lower() in FORBIDDEN_NAMES
    )


def collect() -> tuple[dict[str, bytes], dict[Path, str]]:
    candidates = [REPO / name for name in FILE_PATHS]
    for name in TREE_PATHS:
        folder = REPO / name
        if not folder.is_dir():
            raise ValueError(f"Required directory is absent: {name}")
        candidates.extend(path for path in folder.rglob("*") if path.is_file())
    entries: dict[str, bytes] = {}
    fingerprints: dict[Path, str] = {}
    for path in sorted(set(candidates)):
        if not allowed(path):
            continue
        if path.is_symlink():
            raise ValueError(f"Symlink is not a portable kit input: {path.relative_to(REPO)}")
        data = path.read_bytes()
        entries[path.relative_to(REPO).as_posix()] = data
        fingerprints[path] = digest(data)
    # Hosted large evidence has gzip transport; portable readers use identity.
    document_manifest = "dist/reference/evidence-documents.json"
    if document_manifest in entries:
        documents = json.loads(entries[document_manifest])
        for item in documents["entries"]:
            raw = (REPO / "reference-evidence" / item["path"]).read_bytes()
            if len(raw) != item["bytes"] or digest(raw) != item["sha256"]:
                raise ValueError("Evidence original changed: " + item["path"])
            entries["dist/reference/" + item["path"]] = raw
            entries.pop("dist/reference/" + item["publicPath"], None)
            item["encoding"] = "identity"
            item["publicPath"] = item["path"]
        entries[document_manifest] = (json.dumps(documents, indent=2) + "\n").encode()
    for target, source in ALIASES.items():
        entries[target] = entries[source]
    # Hosted source documents are compressed to keep static deployment bounded.
    # The portable kit carries the unchanged originals and direct identity links.
    index_name = "dist/reference/evidence/source-index.json"
    source_index = json.loads(entries[index_name])
    for item in source_index["entries"]:
        original = item.get("originalPublicPath", item["publicPath"])
        prefix = "evidence/source/"
        if not original.startswith(prefix) or ".." in PurePosixPath(original).parts:
            raise ValueError("Invalid original source location: " + original)
        path = REPO / "reference-source" / original[len(prefix):]
        data = path.read_bytes()
        if len(data) != item["bytes"] or digest(data) != item["sha256"]:
            raise ValueError("Original source bytes differ: " + original)
        entries["dist/reference/" + original] = data
        fingerprints[path] = digest(data)
        item["publicPath"] = original
        item["encoding"] = "identity"
        for key in ("originalPublicPath", "compressedBytes", "compressedSha256"):
            item.pop(key, None)
    source_index["distribution"] = "Portable kit: unchanged original source bytes with direct file links."
    entries[index_name] = (json.dumps(source_index, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    source_readme = REPO / "reference-source/README.md"
    if source_readme.is_file():
        data = source_readme.read_bytes()
        entries["dist/reference/evidence/source/README.md"] = data
        fingerprints[source_readme] = digest(data)
    # The portable reference does not recursively include its download chunks.
    # This explicit marker lets the same download UI explain its local state.
    entries["dist/reference/reference-kit/manifest.json"] = (
        json.dumps({"schemaVersion": 1, "embedded": True, "filename": ARCHIVE.name}, indent=2) + "\n"
    ).encode("utf-8")
    return entries, fingerprints


class HTMLResources(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        for attr in ("src", "href"):
            if values.get(attr):
                self.links.append(values[attr])


def local_target(owner: str, value: str) -> str | None:
    # JavaScript template markup can contain a field named "from". The light
    # dependency scanner must not treat following HTML as an import target.
    if not value or "${" in value or value.startswith("#") or "<" in value or ">" in value:
        return None
    url = urlsplit(value)
    if url.scheme or url.netloc or not url.path:
        return None
    path = unquote(url.path)
    if path.startswith("/"):
        target = posixpath.normpath("dist/" + path.lstrip("/"))
    else:
        target = posixpath.normpath(posixpath.join(posixpath.dirname(owner), path))
    if path.endswith("/"):
        target += "/index.html"
    return target


def validate_dependencies(entries: dict[str, bytes]) -> dict[str, int]:
    required_json = (
        "catalog.json", "source-contracts.json", "erp-audit.json",
        "precision-index.json", "evidence/frame-index.json", "evidence/source-index.json",
    )
    for name in required_json:
        json.loads(entries["dist/reference/" + name])
    precision_index = json.loads(entries["dist/reference/precision-index.json"])
    for family in precision_index["families"]:
        for key in ("evidence", "implementation"):
            target = "dist/reference/" + family[key]
            if target not in entries:
                raise ValueError(f"Missing {key} for family {family['id']}: {target}")
    for name, data in entries.items():
        if re.fullmatch(r"dist/reference/[^/]+-evidence\.json", name):
            evidence = json.loads(data)
            if not isinstance(evidence, dict):
                continue
            verification = evidence.get("verification", {})
            if not isinstance(verification, dict):
                verification = {}
            hash_maps = (
                evidence.get("implementationSha256", {}),
                evidence.get("artifactHashes", {}),
                verification.get("artifactHashes", {}),
            )
            for hashes in hash_maps:
                if not isinstance(hashes, dict):
                    continue
                for relative, expected in hashes.items():
                    target = posixpath.normpath(posixpath.join("dist/reference", relative))
                    if target not in entries or digest(entries[target]) != expected:
                        raise ValueError(f"Implementation evidence hash differs: {target}")
    source_index = json.loads(entries["dist/reference/evidence/source-index.json"])
    for item in source_index["entries"]:
        target = "dist/reference/" + item["publicPath"]
        data = entries[target]
        if len(data) != item["bytes"] or digest(data) != item["sha256"]:
            raise ValueError(f"Decoded-source index does not match packaged bytes: {target}")
    frames = json.loads(entries["dist/reference/evidence/frame-index.json"])
    for frame in frames:
        if "dist/reference/" + frame["path"] not in entries:
            raise ValueError(f"Missing indexed frame: {frame['path']}")
    # The kit intentionally omits the full ERP and its own enclosing ZIP.
    permitted_external_entries = {
        "dist/index.html", "dist/reference/endfield-reference-kit.zip",
    }
    checked: set[tuple[str, str]] = set()
    missing: list[tuple[str, str]] = []
    for owner, data in entries.items():
        if owner.startswith("dist/reference/evidence/"):
            continue  # Decoded game resources are data, not browser dependencies.
        suffix = PurePosixPath(owner).suffix
        if suffix not in {".html", ".css", ".js"}:
            continue
        source = data.decode("utf-8")
        links: list[str] = []
        if suffix == ".html":
            parser = HTMLResources()
            parser.feed(source)
            links.extend(parser.links)
        elif suffix == ".css":
            links.extend(re.findall(r"url\(\s*['\"]?([^)'\"\s]+)", source))
            links.extend(re.findall(r"@import\s+['\"]([^'\"]+)['\"]", source))
        else:
            # Restrict `from` to an import/export declaration. An ordinary
            # validation sentence such as 'quantity from '+lo+' to '+hi must
            # not become a fictitious browser dependency.
            links.extend(re.findall(r"(?:^|[;\n}])\s*(?:import\b\s*(?:[\w$*{},\s]*?\bfrom\s*)?|export\b\s*[\w$*{},\s]*?\bfrom\s*)['\"]([^'\"]+)['\"]", source))
            links.extend(re.findall(r"\b(?:import|fetch)\s*\(\s*['\"]([^'\"]+)['\"]", source))
            links.extend(re.findall(r"(?:src|href)\s*=\s*['\"]([^'\"]+)['\"]", source))
            links.extend(re.findall(r"['\"]((?:\./|\.\./)[^'\"\s<>]+\.(?:png|webp|svg|woff2?|ttf|otf|css|js))['\"]", source))
            links.extend(re.findall(r"['\"]((?:\./)?precision-[^/'\"]+-assets/[^'\"\s<>]+\.(?:png|webp|svg|mp4))['\"]", source))
        for link in links:
            target = local_target(owner, link)
            if not target or target in permitted_external_entries:
                continue
            checked.add((owner, target))
            if target not in entries:
                missing.append((owner, target))
    if missing:
        raise ValueError("Missing browser dependencies: " + json.dumps(sorted(set(missing))))
    for name in entries:
        if name == "dist/reference/reference-kit/manifest.json":
            continue
        if name.startswith("dist/reference/evidence/source/"):
            continue  # Validated against original-byte hashes above.
        if (name.startswith("scripts/") and name not in {"scripts/vectors/curate-erp-icons.py", "scripts/vectors/erp-icon-models.json", "scripts/vectors/reconstruct-sort-menu-shadow.py", "scripts/vectors/reconstruct-sort-capsule-surface.py"}) or not allowed(REPO / name):
            raise ValueError(f"Unexpected temporary or private file in kit: {name}")
    return {
        "decoded_source_files": len(source_index["entries"]),
        "video_frames": len(frames),
        "resolved_runtime_edges": len(checked),
    }


def zip_bytes(entries: dict[str, bytes]) -> bytes:
    manifest = "".join(f"{digest(data)}  {name}\n" for name, data in sorted(entries.items()))
    payload = {**entries, MANIFEST_NAME: manifest.encode("utf-8")}
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in sorted(payload.items()):
            info = zipfile.ZipInfo(name, date_time=STAMP)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            # Already-compressed large public media can be reused verbatim by
            # the verified download manifest, avoiding a duplicate hosted copy.
            reusable = len(data) >= 512 * 1024 and PurePosixPath(name).suffix.lower() in {".mp4", ".webp", ".woff2", ".png", ".jpg", ".jpeg"} and name.startswith("dist/") and (REPO / name).is_file() and (REPO / name).read_bytes() == data
            info.compress_type = zipfile.ZIP_STORED if reusable else zipfile.ZIP_DEFLATED
            archive.writestr(info, data, compress_type=info.compress_type, compresslevel=9)
    result = buffer.getvalue()
    with zipfile.ZipFile(io.BytesIO(result)) as archive:
        if archive.testzip() is not None:
            raise ValueError("ZIP CRC validation failed")
        for name, data in payload.items():
            if archive.read(name) != data:
                raise ValueError(f"ZIP entry differs from source snapshot: {name}")
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the existing archive against the current source snapshot.")
    args = parser.parse_args()
    entries, fingerprints = collect()
    counts = validate_dependencies(entries)
    result = zip_bytes(entries)
    changed = [path.relative_to(REPO).as_posix() for path, before in fingerprints.items() if digest(path.read_bytes()) != before]
    if changed:
        raise ValueError("Packaged sources changed during the build; run again: " + ", ".join(changed))
    parts = []
    hosted_payloads = {}
    shared_ranges = []
    with zipfile.ZipFile(io.BytesIO(result)) as archive:
        for info in archive.infolist():
            if info.compress_type != zipfile.ZIP_STORED or info.file_size < 512 * 1024:
                continue
            candidate = REPO / info.filename
            if not info.filename.startswith("dist/") or not candidate.is_file():
                continue
            name_length, extra_length = struct.unpack_from("<HH", result, info.header_offset + 26)
            start = info.header_offset + 30 + name_length + extra_length
            data = result[start:start + info.file_size]
            if data != candidate.read_bytes():
                raise ValueError("Shared media differs from ZIP bytes: " + info.filename)
            shared_ranges.append((start, start + info.file_size, info.filename))
    def append_gap(start, end):
        for offset in range(start, end, PART_BYTES):
            data = result[offset:min(end, offset + PART_BYTES)]
            path = f"part-{len(hosted_payloads) + 1:03d}.bin"
            hosted_payloads[path] = data
            parts.append({"path":path,"bytes":len(data),"sha256":digest(data)})
    cursor = 0
    for start, end, name in sorted(shared_ranges):
        append_gap(cursor, start)
        data = result[start:end]
        parts.append({"path":posixpath.relpath(name,"dist/reference/reference-kit"),"bytes":len(data),"sha256":digest(data),"sharedPublicAsset":True})
        cursor = end
    append_gap(cursor, len(result))
    rebuilt = b"".join((REPO / "dist/reference/reference-kit" / part["path"]).resolve().read_bytes() if part.get("sharedPublicAsset") else hosted_payloads[part["path"]] for part in parts)
    if rebuilt != result:
        raise ValueError("Published segments do not reconstruct the exact ZIP")
    manifest = {
        "schemaVersion": 1, "filename": ARCHIVE.name, "bytes": len(result),
        "sha256": digest(result), "parts": parts,
    }
    manifest_data = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    if args.check:
        if not ARCHIVE.exists() or ARCHIVE.read_bytes() != result:
            raise ValueError("Existing kit is stale or differs from the reproducible source snapshot; rebuild it.")
        if (PARTS_DIR / "manifest.json").read_bytes() != manifest_data:
            raise ValueError("Published download manifest differs from the reference archive.")
        for path, data in hosted_payloads.items():
            if (PARTS_DIR / path).read_bytes() != data:
                raise ValueError("Published download part differs: " + path)
    else:
        ARCHIVE.parent.mkdir(parents=True, exist_ok=True)
        ARCHIVE.write_bytes(result)
        PARTS_DIR.mkdir(parents=True, exist_ok=True)
        for obsolete in PARTS_DIR.glob("part-*.bin"):
            if obsolete.name not in {part["path"] for part in parts}:
                obsolete.unlink()
        for path, data in hosted_payloads.items():
            (PARTS_DIR / path).write_bytes(data)
        (PARTS_DIR / "manifest.json").write_bytes(manifest_data)
    print(json.dumps({
        "archive": ARCHIVE.relative_to(REPO).as_posix(),
        "mode": "verified" if args.check else "built",
        "files": len(entries) + 1,
        "input_bytes": sum(len(data) for data in entries.values()),
        "archive_bytes": len(result),
        "sha256": digest(result),
        "download_parts": len(parts),
        "maximum_part_bytes": PART_BYTES,
        "reused_public_media_bytes": sum(p["bytes"] for p in parts if p.get("sharedPublicAsset")),
        "hosted_part_bytes": sum(len(data) for data in hosted_payloads.values()),
        **counts,
    }, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (KeyError, OSError, ValueError, zipfile.BadZipFile) as error:
        print(f"Reference kit error: {error}", file=sys.stderr)
        sys.exit(1)

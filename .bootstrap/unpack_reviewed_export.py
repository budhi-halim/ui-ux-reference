#!/usr/bin/env python3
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

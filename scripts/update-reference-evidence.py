#!/usr/bin/env python3
"""Append the revision's recovered source evidence without changing source bytes.

The public precision evidence documents are the discovery roots. A small explicit
owner list supplements records which identify only CAB/object IDs. Only decoded
owner/controller/clip JSON, their provenance, and the owning Lua are copied. Game
bundles, global bundle indices, protected resources and browser scene derivatives
are never exported by this script. Original bytes and source identities are
immutable. Originals live in reference-source/; public copies are deterministic
gzip files with both compressed and original integrity fields in the index.

Usage: python scripts/update-reference-evidence.py --source-root /path/to/study
Migration only: python scripts/update-reference-evidence.py --compress-existing-only
"""
from __future__ import annotations

import argparse
from collections import defaultdict
import gzip
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import sys

REPO = Path(__file__).resolve().parents[1]
LUA_ROOT = "analysis_part1/lua/decoded/Data/LuaScripts"
DUMP_DIRS = (
    "precision_foundations/prefabs", "precision_root/prefabs",
    "precision_controls", "precision_transfer", "precision_filter",
    "analysis_part1/prefabs", "checkpoint/lua_analysis/prefabs",
    "number_fidelity/decoded_popups",
)
# Actual owners in the current modules. Some evidence records contain only the
# virtual prefab/CAB identity, rather than the local dump's pathname.
OWNER_FILES = (
    "precision_filter/commonfilterpanel.json",
    "precision_controls/shopdetailpanel.json",
    "precision_foundations/prefabs/commontoggle.json",
    "precision_foundations/prefabs/commontogglewhite.json",
    "precision_foundations/prefabs/commontogglegroup.json",
    "precision_foundations/prefabs/commontoggle_btn.json",
    "precision_foundations/prefabs/itembigwithtoggle.json",
    "precision_foundations/prefabs/itembig_btn.json",
    "precision_foundations/prefabs/sortnodeup.json",
    "precision_foundations/prefabs/sortnodedown.json",
    "precision_foundations/prefabs/sortnodeup_btn.json",
    "precision_foundations/prefabs/shoppanel.json",
    "precision_foundations/prefabs/inventorypanel.json",
    "precision_foundations/prefabs/itemslotforitembagcontent.json",
    "precision_foundations/prefabs/itembag.json",
    "precision_foundations/prefabs/itembagcontent.json",
    "precision_foundations/prefabs/depot.json",
    "precision_foundations/prefabs/depotcontent.json",
    "precision_foundations/prefabs/tabspc.json",
    "precision_foundations/prefabs/tabsmobile.json",
    "precision_foundations/prefabs/charinfotalentpanel.json",
    "precision_foundations/prefabs/charinfotalentupgradepanel.json",
    "precision_foundations/prefabs/loadingpanel.json",
    "precision_foundations/prefabs/battlepasspanel.json",
    "precision_foundations/prefabs/battlepasstaskpanel.json",
    "precision_foundations/prefabs/battlepassplanpanel.json",
    "precision_foundations/prefabs/adventurerewardpanel.json",
    "precision_foundations/prefabs/achievementmainpanel.json",
    "precision_foundations/prefabs/achievementlistpanel.json",
    "precision_foundations/prefabs/mainmedal.json",
    "precision_foundations/prefabs/mainmedalslot.json",
    "precision_foundations/prefabs/dungeonbossentrypanel.json",
    "precision_foundations/prefabs/inputmanagercanvas.json",
    "precision_foundations/prefabs/wikisearchpanel.json",
    "precision_foundations/prefabs/wikisearchgroupitems.json",
    "precision_foundations/prefabs/wikisearchgrouptutorials.json",
    "precision_foundations/prefabs/prtsinvestigatedetailpanel.json",
    "precision_foundations/prefabs/prtsinvestigatereportpanel.json",
    "precision_foundations/prefabs/prtsinvestigategallerypanel.json",
    "precision_foundations/prefabs/worldleveltipspopuppanel.json",
    "precision_foundations/prefabs/worldlevelpopuppanel.json",
    "precision_foundations/prefabs/facdecoratepanel.json",
    "precision_transfer/commonmoneyexchangepanel.json",
    "precision_transfer/staminapopuppanel.json",
    "precision_transfer/dungeoncustomrewardpanel.json",
    "precision_transfer/dungeonsettlementpopuppanel.json",
    "precision_transfer/customrewardradiocomp.json",
    "precision_transfer/walletbarpanel.json",
    "precision_transfer/itemrewardtypetag.json",
    "analysis_part1/prefabs/equiptechpanel.json",
    "analysis_part1/prefabs/usableitemchestpanel.json",
    "checkpoint/lua_analysis/prefabs/itemtipspanel.json",
)
SUPPORT_FILES = (
    "analysis_part1/visuals/font_mapping_summary.json",
    "analysis_part1/visuals/text_component_font_assignments.json",
    "precision_foundations/fonts-export.json",
    "precision_foundations/font-en-static-subset.json",
    "precision_foundations/alternative-face-metrics.json",
    "precision_foundations/commontoggle-controller-resolved.json",
    "precision_foundations/itembig-controller-resolved.json",
    "precision_foundations/navigation-motion-evidence.json",
    "precision_foundations/opening-motion-evidence.json",
    "precision_foundations/pass-plan-motion-evidence.json",
    "precision_foundations/achievement-authority-motion-evidence.json",
    "precision_controls/shopdetail-clip-99.json",
    "precision_controls/shopdetail-clip-105.json",
    "precision_transfer/clip-evidence.json",
    "precision_transfer/local-clip-evidence.json",
    "precision_root/feedback-clips.json",
    "precision_root/motion-clips.json",
    "precision_root/world-clips.json",
    "precision_information/motion.json",
    "precision_information/controllers.json",
    "precision_information/furnishing-dots-material.json",
    "precision_information/furnishing-blur-material.json",
    "precision_workflows/motion.json",
    "precision_workflows/controllers.json",
    "precision_filter/dependencies/17121.json",
    "precision_filter/dependencies/17198.json",
    "precision_filter/dependencies/17257.json",
    "precision_filter/17121-bound.json",
    "precision_filter/17121-bound-stream.json",
    "precision_filter/17198-bound.json",
    "precision_filter/17198-bound-stream.json",
    "precision_filter/17257-bound.json",
    "precision_filter/17257-bound-stream.json",
    "precision_filter/sort-controller.json",
    "codex-reference/audit-evidence/craft-button-controller.json",
    "codex-reference/audit-evidence/confirm-controller.json",
    "codex-reference/audit-evidence/cancel-controller.json",
)
# Lua used to prepare the fixtures and explain runtime state. Resolve against
# the decoded Lua tree so the original folder hierarchy is retained.
LUA_NAMES = """
InventoryCtrl CharInfoTalentCtrl CharInfoTalentUpgradeCtrl LoadingCtrl LoginRootCtrl
BattlePassCtrl BattlePassTaskCtrl BattlePassPlanCtrl PhaseBattlePass AdventureRewardCtrl
AchievementMainCtrl AchievementListCtrl AdventureRewardDocCell ShortInfoCell MedalGroup
MedalSlotHolder Medal ItemBag Depot ItemSlotForItemBagContent ItemBagContent DepotContent
CommonToggle CommonToggleGroup Tabs Item ItemSelectList SortNode NumberSelector
ShopDetailCtrl ShopCtrl EquipTechCtrl FilterUtils CommonFilterCtrl WikiSearchCtrl
WikiSearchGroupItems WikiSearchGroupTutorials WikiItemInfo WikiTutorialTab
PRTSInvestigateDetailCtrl PRTSInvestigateReportCtrl PRTSInvestigateGalleryCtrl
PRTSInvestigateCategoryCell PRTSRichContent RichContent WorldLevelTipsPopupCtrl
WorldLevelPopUpCtrl FacDecorateCtrl BuildingCommon ItemDescNode ItemObtainWays
ItemTipsCtrl CommonMoneyExchangeCtrl DungeonCustomRewardCtrl DungeonSettlementPopupCtrl
StaminaPopUpCtrl UsableItemChestCtrl MoneyCellConfig WalletBarCtrl CustomRewardRadioComp
ItemCellForSelect MoneyCell WalletBarPlaceholder AIBarkCtrl CommonHudToastCtrl Toast
CommonItemToastCtrl CommonNewToastCtrl CommonTaskTrackHudCtrl CommonTaskTrackToastCtrl
CommonToastCtrl EquipEnhanceResultCtrl SkillUpgradePopUpCtrl ManualCraftPopupsCtrl
CommonPopUpCtrl QuickMenuCtrl CharFormationCtrl MapCtrl RegionMapCtrl MissionHudCtrl
DungeonBossEntryCtrl
""".split()
EXCLUDED_FILE_NAMES = {"cab-index.json", "dependency-index.json", "hierarchy.json"}
PATH_PATTERN = re.compile(r"(?:[A-Za-z0-9_.-]+/)*[A-Za-z0-9_.-]+\.(?:json|lua|md)(?![A-Za-z0-9_])")
ASSET_PATTERN = re.compile(r"assets/[A-Za-z0-9_./-]+\.(?:prefab|controller|anim)", re.IGNORECASE)


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def walk(value):
    yield value
    if isinstance(value, dict):
        for key, child in value.items():
            yield key
            yield from walk(child)
    elif isinstance(value, list):
        for child in value:
            yield from walk(child)


def safe_relative(value: str) -> str:
    path = PurePosixPath(value)
    if path.is_absolute() or ".." in path.parts:
        raise ValueError(f"Not a safe relative source path: {value}")
    return path.as_posix()


def deterministic_gzip(data: bytes) -> bytes:
    """No source filename, timestamp, or platform-specific OS header is stored."""
    output = io.BytesIO()
    with gzip.GzipFile(filename="", mode="wb", fileobj=output,
                       compresslevel=9, mtime=0) as stream:
        stream.write(data)
    return output.getvalue()


def immutable_write(path: Path, data: bytes, dry_run: bool):
    if path.is_symlink():
        raise ValueError(f"Evidence target is a symlink: {path}")
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError(f"Immutable evidence differs: {path}")
        return
    if not dry_run:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def encoded_entry(entry: dict, data: bytes, site: Path, public: Path,
                  dry_run: bool) -> dict:
    relative = safe_relative(entry["path"])
    if len(data) != entry["bytes"] or sha(data) != entry["sha256"]:
        raise ValueError(f"Original evidence hash mismatch: {relative}")
    original_public = entry.get("originalPublicPath", entry["publicPath"])
    if original_public != "evidence/source/" + relative:
        raise ValueError(f"Unexpected original source URL: {original_public}")
    compressed = deterministic_gzip(data)
    updated = dict(entry)
    updated.update({
        "publicPath": original_public + ".gz",
        "originalPublicPath": original_public,
        "encoding": "gzip",
        "compressedBytes": len(compressed),
        "compressedSha256": sha(compressed),
    })
    immutable_write(site / "reference-source" / relative, data, dry_run)
    immutable_write(public / updated["publicPath"], compressed, dry_run)
    return updated


def prepare_existing(entries: list[dict], site: Path, public: Path,
                     dry_run: bool) -> tuple[list[dict], list[Path], dict]:
    """Verify both representations; stage migration before removing public raw files."""
    prepared = []
    removals = []
    indexed_originals = set()
    migrated = 0
    for entry in entries:
        relative = safe_relative(entry["path"])
        source = public / safe_relative(entry["publicPath"])
        raw = site / "reference-source" / relative
        if source.is_symlink() or raw.is_symlink():
            raise ValueError(f"Indexed evidence is a symlink: {relative}")
        if entry.get("encoding") == "gzip":
            compressed = source.read_bytes()
            if len(compressed) != entry["compressedBytes"] or sha(compressed) != entry["compressedSha256"]:
                raise ValueError(f"Compressed evidence hash mismatch: {relative}")
            data = gzip.decompress(compressed)
            if len(data) != entry["bytes"] or sha(data) != entry["sha256"]:
                raise ValueError(f"Decompressed evidence hash mismatch: {relative}")
            if raw.read_bytes() != data:
                raise ValueError(f"Original/decompressed bytes differ: {relative}")
            if entry.get("originalPublicPath") != "evidence/source/" + relative or entry["publicPath"] != entry["originalPublicPath"] + ".gz":
                raise ValueError(f"Unexpected compressed source URL: {relative}")
            prepared.append(dict(entry))
        elif entry.get("encoding") in (None, "identity"):
            data = source.read_bytes()
            prepared.append(encoded_entry(entry, data, site, public, dry_run))
            migrated += 1
        else:
            raise ValueError(f"Unsupported source encoding: {entry.get('encoding')}")
        original_public = public / prepared[-1]["originalPublicPath"]
        indexed_originals.add(original_public)
        if original_public.exists():
            if original_public.read_bytes() != data:
                raise ValueError(f"Public raw evidence differs: {relative}")
            removals.append(original_public)

    # Preserve unindexed supporting documents too (currently source/README.md),
    # without turning them into additional catalog or source records.
    extra_count = extra_bytes = extra_compressed = 0
    source_folder = public / "evidence/source"
    for source in sorted(source_folder.rglob("*")):
        if not source.is_file() or source.suffix == ".gz" or source in indexed_originals:
            continue
        if source.is_symlink():
            raise ValueError(f"Supporting evidence is a symlink: {source}")
        relative = source.relative_to(source_folder)
        data = source.read_bytes()
        compressed = deterministic_gzip(data)
        immutable_write(site / "reference-source" / relative, data, dry_run)
        immutable_write(source.with_name(source.name + ".gz"), compressed, dry_run)
        removals.append(source)
        extra_count += 1
        extra_bytes += len(data)
        extra_compressed += len(compressed)
    return prepared, removals, {
        "migratedEntries": migrated,
        "supportingDocumentsMoved": extra_count,
        "supportingOriginalBytes": extra_bytes,
        "supportingCompressedBytes": extra_compressed,
    }


def commit_index(index: dict, index_path: Path, removals: list[Path], dry_run: bool):
    if dry_run:
        return
    # Commit the new URLs only after the original files and gzip counterparts
    # have been validated/written. The old public files are removed last.
    temporary = index_path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n")
    temporary.replace(index_path)
    for path in removals:
        path.unlink()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", type=Path)
    parser.add_argument("--site-root", type=Path, default=REPO)
    parser.add_argument("--compress-existing-only", action="store_true",
                        help="Migrate/validate the current index without discovering additional sources")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    if not args.compress_existing_only and args.source_root is None:
        parser.error("--source-root is required unless --compress-existing-only is used")
    root = args.source_root.resolve() if args.source_root else None
    site = args.site_root.resolve()
    public = site / "dist/reference"
    index_path = public / "evidence/source-index.json"
    index = json.loads(index_path.read_text())
    original = index["entries"]
    indexed = {entry["path"]: entry for entry in original}
    if len(indexed) != len(original):
        raise ValueError("Existing source index contains duplicate paths")
    prepared_original, public_raw_removals, storage = prepare_existing(original, site, public, args.dry_run)
    if args.compress_existing_only:
        index["entries"] = prepared_original
        commit_index(index, index_path, public_raw_removals, args.dry_run)
        report = {"schemaVersion": 1, "dryRun": args.dry_run,
                  "preservedEntries": len(original),
                  "originalBytes": sum(e["bytes"] for e in original),
                  "compressedBytes": sum(e["compressedBytes"] for e in prepared_original),
                  "originalSourceDirectory": "reference-source", **storage}
        if args.report:
            args.report.parent.mkdir(parents=True, exist_ok=True)
            args.report.write_text(json.dumps(report, indent=2) + "\n")
        print(json.dumps(report, indent=2))
        return 0

    selected: dict[str, set[str]] = defaultdict(set)
    missing: dict[str, set[str]] = defaultdict(set)
    excluded: dict[str, set[str]] = defaultdict(set)
    ambiguous: dict[str, list[str]] = {}
    clip_refs: dict[str, set[str]] = defaultdict(set)
    clip_names: dict[str, set[str]] = defaultdict(set)
    metadata = []
    source_prefixes = {part.split('/')[0] for part in OWNER_FILES + SUPPORT_FILES}
    source_prefixes.update(("motion_audit", "number_fidelity", "precision_root", "precision_information", "precision_workflows"))
    lua_by_name: dict[str, list[Path]] = defaultdict(list)
    for path in (root / LUA_ROOT).rglob("*.lua"):
        lua_by_name[path.stem.lower()].append(path)
    dumps_by_name: dict[str, list[Path]] = defaultdict(list)
    for folder in DUMP_DIRS:
        for path in (root / folder).glob("*.json"):
            if not path.name.endswith((".externals.json", ".provenance.json")):
                dumps_by_name[path.stem.lower()].append(path)
    focus = root / "checkpoint/unity_decode/animations/focus_curves.json"
    clip_by_id: dict[str, list[str]] = defaultdict(list)
    clip_by_name: dict[str, list[str]] = defaultdict(list)
    if focus.exists():
        for row in json.loads(focus.read_text()):
            file = row.get("full_parse_file")
            if file:
                relative = "checkpoint/unity_decode/animations/" + file
                clip_by_id[str(row["object_id"])].append(relative)
                clip_by_name[row.get("name", "").lower()].append(relative)

    def add(relative: str, reason: str, required: bool = True):
        relative = safe_relative(relative)
        path = root / relative
        if path.name in EXCLUDED_FILE_NAMES or path.suffix.lower() not in {".json", ".lua", ".md"}:
            excluded[relative].add(reason)
            return
        if relative in indexed:
            selected[relative].add(reason)
            return
        if not path.is_file():
            if required:
                missing[relative].add(reason)
            return
        if path.is_symlink() or not path.resolve().is_relative_to(root):
            raise ValueError(f"Source escapes the supplied root: {relative}")
        selected[relative].add(reason)

    def add_with_sidecars(relative: str, reason: str, required: bool = True):
        add(relative, reason, required)
        if relative.endswith(".json") and not relative.endswith((".externals.json", ".provenance.json")):
            for suffix in (".externals.json", ".provenance.json"):
                add(relative[:-5] + suffix, f"External/provenance sidecar for {relative}", False)

    def add_lua(name: str, reason: str, required: bool = False):
        matches = lua_by_name.get(Path(name).stem.lower(), [])
        if len(matches) == 1:
            add(matches[0].relative_to(root).as_posix(), reason)
        elif len(matches) > 1:
            ambiguous[name] = [p.relative_to(root).as_posix() for p in matches]
        elif required:
            missing[f"Lua basename: {name}"].add(reason)

    def source_path(token: str, reason: str):
        # Strip old absolute environment prefixes while retaining source-root
        # hierarchy. Runtime public module names are not raw source candidates.
        for prefix in source_prefixes:
            pos = token.find(prefix + "/")
            if pos >= 0:
                token = token[pos:]
                add_with_sidecars(token, reason)
                return
        if token.startswith("Data/LuaScripts/"):
            add(LUA_ROOT + "/" + token[len("Data/LuaScripts/"):], reason)
        elif token.startswith(("UI/", "Common/", "Const/", "Phase/")) and token.endswith(".lua"):
            add(LUA_ROOT + "/" + token, reason)
        elif token.endswith(".lua"):
            add_lua(token, reason, True)
        elif re.fullmatch(r"\d+_-?\d+\.json", token):
            add("checkpoint/unity_decode/animations/" + token, reason)

    def inspect(value, reason: str):
        for item in walk(value):
            if isinstance(item, str):
                for token in PATH_PATTERN.findall(item):
                    source_path(token, reason)
                for asset in ASSET_PATTERN.findall(item):
                    stem = Path(asset).stem.lower()
                    if asset.lower().endswith(".anim"):
                        clip_names[stem].add(reason)
                    else:
                        for path in dumps_by_name.get(stem, []):
                            add_with_sidecars(path.relative_to(root).as_posix(), f"Virtual owner {asset} in {reason}")
            elif isinstance(item, dict):
                pid = item.get("clipObject")
                if pid is None and "curves" in item:
                    pid = item.get("objectId", item.get("object", item.get("id")))
                if pid is None and "curveCount" in item:
                    pid = item.get("sourceObject")
                if pid is not None and str(pid) != "0":
                    clip_refs[str(pid)].add(reason)
                if "full_parse_file" in item:
                    add("checkpoint/unity_decode/animations/" + item["full_parse_file"], reason)

    precision_files = sorted(public.glob("precision-*-evidence.json"))
    for path in precision_files:
        payload = json.loads(path.read_text())
        inspect(payload, path.name)
        metadata.append({"path": path.name, "bytes": path.stat().st_size, "sha256": sha(path.read_bytes())})
    for relative in OWNER_FILES:
        add_with_sidecars(relative, "Current revision owner supplement")
    # Every root owner listed here was exported for feedback, motion or world
    # specimens. The public evidence sourceFiles also provides these paths.
    for path in sorted((root / "precision_root/prefabs").glob("*.provenance.json")):
        relative = path.relative_to(root).as_posix().replace(".provenance.json", ".json")
        if relative in selected:
            add_with_sidecars(relative, "Root sourceFiles owner")
    for relative in SUPPORT_FILES:
        add_with_sidecars(relative, "Referenced clip/controller/font evidence supplement")
        path = root / relative
        if path.is_file() and path.suffix == ".json":
            inspect(json.loads(path.read_text()), relative)
    for folder in ("precision_information", "precision_workflows"):
        for path in sorted((root / folder).glob("controller-*.json")):
            add_with_sidecars(path.relative_to(root).as_posix(), f"Owning native controller dump for {folder}")
    # Original number-selector controller and its native state clips are distinct
    # from the older incorrect controller dump in the same extraction folder.
    for path in sorted((root / "checkpoint/unity_decode/numberselector_controller").glob("*_actual_*.json")):
        add(path.relative_to(root).as_posix(), "Actual NumberSelector controller/state source")
    for name in LUA_NAMES:
        add_lua(name, "Runtime owner/widget supplement")
    for relative in list(selected):
        stem = Path(relative).stem.lower()
        if stem.endswith("panel"):
            add_lua(stem[:-5] + "Ctrl", f"Owning Lua for {relative}")
        add_with_sidecars(relative, "Referenced evidence sidecars")
    for pid, reasons in clip_refs.items():
        for relative in clip_by_id.get(pid, []):
            add(relative, "Referenced AnimationClip " + pid + " from " + ", ".join(sorted(reasons)))
    for name, reasons in clip_names.items():
        for relative in clip_by_name.get(name, []):
            add(relative, "Referenced animation " + name + " from " + ", ".join(sorted(reasons)))
        for path in dumps_by_name.get(name, []):
            add_with_sidecars(path.relative_to(root).as_posix(), "Native animation dump " + name)

    # Identify references without standalone clip JSON. An embedded clip in an
    # owner/controller/aggregate already selected is a complete raw alternative.
    represented_clips = set()
    for relative in selected:
        path = root / relative
        if path.suffix != ".json" or not path.is_file():
            continue
        try:
            payload = json.loads(path.read_text())
        except (ValueError, UnicodeError):
            continue
        for item in walk(payload):
            if not isinstance(item, dict):
                continue
            if item.get("type") == "AnimationClip" and isinstance(item.get("data"), dict):
                represented_clips.add(str(item.get("path_id", item.get("pathId", ""))))
            if "clipObject" in item and isinstance(item.get("data"), dict) and "m_FloatCurves" in item["data"]:
                represented_clips.add(str(item["clipObject"]))
    unresolved_clips = []
    for pid, reasons in sorted(clip_refs.items()):
        available_files = [r for r in clip_by_id.get(pid, []) if r in selected and ((root / r).is_file() or r in indexed)]
        if pid not in represented_clips and not available_files:
            unresolved_clips.append({"objectId": pid, "referencedBy": sorted(reasons), "status": "No standalone/full raw clip JSON was retained; authored curve/provenance aggregate remains available where referenced."})

    additions = []
    for relative in sorted(set(selected) - set(indexed)):
        path = root / relative
        data = path.read_bytes()
        public_path = "evidence/source/" + relative
        entry = {"path": relative, "publicPath": public_path,
                 "bytes": len(data), "sha256": sha(data)}
        additions.append(encoded_entry(entry, data, site, public, args.dry_run))
    report = {
        "schemaVersion": 1,
        "policy": "Original recovered source bytes are retained unchanged in reference-source/. Hosted copies use deterministic gzip. Source identities, original bytes/hashes and already indexed compressed bytes/hashes are immutable. Game bundles, protected payloads, global bundle indices and browser scene derivatives are excluded.",
        "dryRun": args.dry_run,
        "precisionEvidence": metadata,
        "preservedEntries": len(original),
        "preservedBytes": sum(e["bytes"] for e in original),
        "addedEntries": len(additions),
        "addedBytes": sum(e["bytes"] for e in additions),
        "totalEntries": len(original) + len(additions),
        "totalBytes": sum(e["bytes"] for e in original + additions),
        "totalCompressedBytes": sum(e["compressedBytes"] for e in prepared_original + additions),
        "originalSourceDirectory": "reference-source",
        "storage": storage,
        "missingPaths": [{"path": p, "referencedBy": sorted(r)} for p, r in sorted(missing.items()) if p not in selected],
        "ambiguousLuaBasenames": ambiguous,
        "unresolvedRawClipReferences": unresolved_clips,
        "intentionallyExcluded": [{"path": p, "referencedBy": sorted(r)} for p, r in sorted(excluded.items())],
        "addedPaths": [e["path"] for e in additions],
    }
    index["entries"] = prepared_original + additions
    commit_index(index, index_path, public_raw_removals, args.dry_run)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k not in {"precisionEvidence", "addedPaths", "intentionallyExcluded", "unresolvedRawClipReferences"}}, indent=2))
    print(f"Unresolved raw clip references: {len(unresolved_clips)}; intentionally excluded path references: {len(excluded)}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError) as error:
        print(f"Evidence update failed: {error}", file=sys.stderr)
        raise SystemExit(1)

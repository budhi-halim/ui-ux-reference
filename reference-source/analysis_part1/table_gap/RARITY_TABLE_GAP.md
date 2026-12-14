# Remaining item-rarity palette gap

10 December 2026 — Asia/Jakarta

## What is established

`Common/Utils/UIUtils.lua` lines 909–912 reads `Tables.rarityColorTable[rarity].color` and parses that string as a color. This is a runtime table dependency. A prefab's serialized default rarity-line tint does not settle the live palette.

No additional table is needed for the notification lifetimes examined in this study: ordinary and HUD toast timers come from prefab configuration, while CommonNewToast follows animation completion. Collecting unrelated notification tables would not address a demonstrated gap.

## What the supplied archives contain

The original 20-file collector contains the current and shipping indexes, an inventory, and selected core resources. The six-file followup contains the BundleManifest and its catalog plus catalogs for the main/initial bundles, Lua and JsonData. The later 18,048-resource collection contains the selected Lua, UI JSON, and bundles.

None of these uploaded collections contains the **Table catalog or its table payload chunks**. The older followup's JsonData catalog was decoded and checked: it has 43,207 entries and no rarity-color table or Data/Table target. Therefore the missing palette cannot be resolved merely by re-decoding the already transferred Part 1.

## Precisely identified next catalog

The original index files' hashes were verified against their collector manifest and the existing collection plan. The simple index transform was reproduced from the exact previously cited source blob; all four yielded valid UTF-8 JSON. The current main index identifies the Table group's catalog as:

| Field | Verified value |
|---|---|
| Current index version | `12286495-6` |
| Relative catalog path | `Endfield_Data/Persistent/VFS/42A8FCA6/42A8FCA6.blc` |
| Size | 97,895 bytes |
| Current catalog MD5 | `21e82345e5a19849028572e681aca91d` |
| Resource type | 18 |
| Group hash | `42A8FCA6` |

The inventory reports this exact path present at the expected size. The shipping path `Endfield_Data/StreamingAssets/VFS/42A8FCA6/42A8FCA6.blc` also exists and has the **same size**, but its shipping index expects a different MD5, `1eaf16643e9f89cbec636e470cc2cfa3`. It must not silently replace the current catalog.

The current Table group comprises one catalog plus 68 CHKs. The CHKs total 236,257,709 bytes and are distributed between Persistent and StreamingAssets. Each current-index CHK has at least one matching path and size in the original inventory. This establishes candidate storage locations, not which CHK contains the rarity-color table.

## Smallest justified followup

The exact rarity virtual filename, source CHK, offset, length, encryption flag and IV seed remain unknown until the **97,895-byte current catalog** is read. It would be incorrect to invent the path or infer its CHK from a small file's size.

A narrow one-pass helper can validate the current catalog and index version on the user's computer, decode its virtual filenames, locate the rarity-color resource, and copy only that resource's byte range with the catalog and provenance. If the semantic filename is absent or ambiguous, it should report that condition rather than copying every Table chunk. This avoids both another whole-game collector and an unnecessary approximately 236 MB table upload. It also avoids requiring two separate user transfers solely to learn the catalog's range mapping.

This analysis prepares metadata only; no new collector was created here.

## Saved evidence

- `rarity_catalog_candidate_plan.json`: exact catalog identity, all four existing index guards, current Table-group chunk metadata and known inventory locations.
- `table_group_index.json`: current Table-group entries and physical candidates.
- `initial_indexes/`: decoded original indexes, their manifest and inventory; `raw/` preserves the four guarded index files.
- `775A31D1.catalog.json`: decoded JsonData catalog, establishing that it does not supply the desired palette table.
- `metadata_integrity.json`: all six prior followup files passed their recorded SHA-256, size and MD5 checks.
- `references/IOOO000iiI.cs`: exact public index-transform source from blob `1b81ab2b81665d7f03a6cbbd167791ad74a4a970` in `shiikwi/FkArkEnd`.

Primary format references: [index text transform](https://github.com/shiikwi/FkArkEnd/blob/main/Beyond.Security/IOOO000iiI.cs) and [resource group mapping](https://github.com/shiikwi/FkArkEnd/blob/main/DirList.md). The published mapping labels `42A8FCA6` as Table/SparkBuffer. The current file identities and availability above come from the user's validated indexes and inventory, not from assuming the public repository describes the exact installed version.

# Revision 9 · General waits and ERP icons

## Loading studio

The letter-based collection has been removed from the current demo and portable kit. Its renderer, fonts, editing controls and obsolete brand assets are no longer shipped. Previous branded gallery links resolve to Open circuit. Revision 8 remains available in source history.

The general collection now contains **20 indicators**, with ten additions: Quiet dots, Write head, Focus sweep, Packet transfer, Merge lanes, Sync loop, Queue tickets, Connection ping, Calculation grid and Quiet rail. The original ten remain.

A shared **Wait type** filter helps choose among brief actions, save/update, search/filter, synchronization, transfers, imports, preparation/export, calculations, connections/retries and queued work. Registry metadata drives filtering, labels and copied usage. Stage/Inline, appearance and motion retain the existing shared control implementation.

Every animation is indeterminate. Task status and actual progress belong to the real task; the artwork does not invent completion percentages or successful results. Reduced motion leaves a steady visible signal. Hidden, filtered-out, offscreen and inactive indicators suspend through the shared lifecycle owner.

See [loading-studio-guide.md](loading-studio-guide.md) and [general-loading-options.md](general-loading-options.md).

## Curated icon collection

The icon gallery now reads a dedicated ERP manifest. It no longer exposes the raw game inventory, painted illustrations, unavailable source records, controller prompts or unfinished automatic traces. The selected **48 symbols**—46 native reconstructions and the Rp / $ adaptations—have business-oriented names and usage notes, with smooth finished SVGs and their source comparisons. Eleven already-active native bindings now resolve to the same curated SVG files.

The collection supports category and semantic search, enlarged comparison, source provenance, SVG download and copying. It uses the existing dropdown and reserved-scrollbar components. The original native assets required by the Endfield reference remain separate source/runtime dependencies; hiding a game symbol from the ERP gallery does not remove a dependency from a native specimen.

See [erp-icon-guide.md](erp-icon-guide.md) and [erp-icons.json](erp-icons.json).

## Scope

This update changes the loading study and ERP icon collection, along with shared bindings for selected reconstructed icons. It preserves the current ERP flows, source controls and previously corrected touch-target/artwork separation. General loader artwork is a deliberate browser adaptation; source-derived icon reconstruction records its original asset and reconstruction method.

## Verification

**120 automated tests passed**, along with exact SVG regeneration, original-source hashes and SVG resource validation. Browser checks covered filtering, stage/inline modes, reduced motion, copied usage, icon pagination, source comparison, copy/download and local overflow at 393px and 320px. Verification results are recorded in `evidence/revision-verification.json`. They cover the changed components and their integration, not every native game screen or performance on a physical phone.

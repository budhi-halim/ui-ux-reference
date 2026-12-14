# Sweet Times UI / UX reference repository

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

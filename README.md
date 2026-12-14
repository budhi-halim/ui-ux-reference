# ui-ux-reference

Sweet Times ERP UI / UX reference, published as ordinary source files on `master`.
The native reference, adapted ERP library, notification examples, general loading
examples, approved comparison, evidence, and source extraction are included.

## Start here

- [Live GitHub Pages demo](https://budhi-halim.github.io/ui-ux-reference/)
- [Standalone reference](https://budhi-halim.github.io/ui-ux-reference/dist/reference/)
- [ChatGPT Site](https://sweet-times-endfield-erp.halimbudhiarto.chatgpt.site)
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

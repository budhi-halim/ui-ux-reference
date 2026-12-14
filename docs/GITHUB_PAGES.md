# GitHub Pages and local development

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

# Yuqi Peng · Horizon Review

Astro builds [Yuqi Peng’s website](https://yuqipeng77.github.io/). The GitHub Pages workflow builds and checks the site, then deploys only dist/ from master. Edit src/ and public/ and commit the sources.

## Local setup

Use Node 22.12+ or 24, Python 3.11+ and Poppler (pdftotext).

```sh
npm ci
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run check
npm run build
npm test
npm run preview
```

Set SITE_URL to the final origin before building for a different host.
Use a domain root because routes start with /. The preview serves the built
PDF, redirects and assets. Rebuild after changes.

## Editing content

- Edit the three paragraphs in `src/data/biography.md`.
- Copy a YAML file in `src/data/papers/` for a new publication. Use the
  short name as the filename, preserving capitalization. Set accepted to
  YYYY-MM-DD. The same entry supplies Research, the detail page, the news
  item, and both CVs. The announcement follows the linked short name.
- Copy a file in `src/data/projects/` for a project. The filename supplies
  its CV anchor. Use YYYY-MM for date. Points appear on the CV.
- Education, experience, skills, awards and other news live in `src/data/`.
  The pages field selects which awards appear on each page. Order matters.
- `src/data/index.ts` validates the data and defines sort order. Keep links
  absolute for external resources. Put local images under `public/images/`.
- Update contact links in `src/components/SocialLinks.astro`. The PDF picks
  up the name and email from the homepage.

## Implementation

`src/layouts/Layout.astro` contains metadata, artwork and page structure.
`src/components/` holds shared navigation, author lists, work cards and awards.
`src/pages/` maps to routes. The three legacy redirects are in `public/`.

`scripts/assets.mjs` assembles the styles in cascade order and bundles
TypeScript before Astro runs. The homepage uses one render-blocking module
to keep the first frame stable. The scene caches the landscape and draws
water and particles on top. The solar calculation intentionally uses a
fixed Tucson morning. The canvas supports pointer gestures, Enter, Space,
arrow keys and P to pause. Keep the still images for the fallback.

`scripts/cv.py` typesets the generated CV article as a PDF. Check the page
breaks when adding content. Update the renderer for new section types.
The PDF uses the built site origin for internal links.

## Checks

The tests verify local targets, page metadata, publication consistency,
PDF content and the canvas drawing sequence. The animation fixtures use
version 43 at two sizes. Review any trace differences before updating
fixtures. Tests do not require external websites to be online.

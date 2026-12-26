# Horizon interface draft

This branch reserves a Jekyll layout and its partials. No current document selects it.
The draft does not ship a renderer, styles or browser code. The declarations in
[interfaces.d.ts](interfaces.d.ts) describe the browser boundary for review.

## Page contracts

Use `layout: horizon` with one `view` value. The [layout](../_layouts/horizon.html)
selects the matching partial in [the includes directory](../_includes/horizon/).
[Navigation](../_data/horizon/navigation.yml) owns the five top-level destinations
and their scene modes. A detail page inherits its parent's mode.

| View | Destination | Input at activation |
| --- | --- | --- |
| home | `/` | New `_pages/home.md`, title, `chinese_name: 彭瑀琦`, short Markdown intro covering university and research. Reuse `site.author` for the portrait, location and links. |
| about | `/about/` | Move `_pages/about.md` here in the same change that creates Home. Remove the old redirect from this path and retain `/about.html`. Supply the bio, ordered `news` entries with `when` and `text`, and optional photos with `src`, `alt` and optional `caption`. |
| research | `/publications/` | Keep `_pages/publications.html`. The [selection](../_data/horizon/selected.yml) lists exact permalinks in display order. |
| project | Existing `/publication/TARA` and `/publication/GLAD` | Reuse `_publications/*.md`. Add a plain-text `summary`, optional `question` and optional `figure` with `src` and `alt`. Preserve author emphasis, paper and code links, venue and abstract. |
| notes | `/notes/` | New `_pages/notes.html` lists `site.blog` by descending date. Existing external entries use `redirect_to`. Verify that Jekyll discovers the extensionless `_blog/Normalization` before launch. |
| lesson | `/blog/:path/` | Local `_blog/*.md` entries supply title, date, summary and Markdown. No redirect. |
| cv | `/cv/` | Keep `_pages/cv.md`, `/resume`, the PDF reference and existing sections. Normalize main section headings to level two with stable IDs. |

The current homepage and redirects must stay together until the route switch.
Do not attach the old layout's sidebar or navigation to the new shell.
The HTML prototype's hash routes would prevent direct Jekyll links to individual
papers. Native document URLs preserve bookmarks and leave fragments free for CV sections.

## Browser boundary

Planned runtime paths are `assets/js/horizon/index.js` for startup,
`assets/js/horizon/scene.js` for the scene, `assets/js/horizon/cv.js` for the
section index and `assets/css/horizon.css` for layout and the static fallback.
The page supplies DOM elements. No SPA router or TypeScript build is needed.

```js
const stop = mountScene(canvas, { mode: 'tucson' })
// When removing this canvas, release its resources.
stop()

// Only on the CV page, after both elements exist.
const removeLinks = mountCvIndex(cvBody, cvIndex)
```

- Read the mode from `canvas[data-scene]`. Only Home can select `tucson`.
  Use Tucson's local clock and the date to estimate the sun's path. Night has
  no sun. Do not request visitor location or display a code panel or controls.
- A sky tap releases a bird. A water tap starts ripples. A horizontal drag stirs
  wind and suppresses the tap. Preserve vertical scrolling, text and links.
  Enter, Space and the left and right arrows provide keyboard equivalents.
- Keep animation work bounded. Stop ambient motion for reduced motion and
  hidden documents. A morning scene redraws only for size changes, with no
  clock, gesture handlers or animation loop.
- Select `[data-cv-body]` and `[data-cv-index]` only on the CV. Missing optional
  data must leave the page readable. Use plain links even when motion is off.

## Review checks

Run `python _horizon/check.py` from the repository root with PyYAML installed.
This checks source contracts only. For example, the first selected URL resolves
to TARA. Its venue is AAAI 2026 although its source date is in 2025. Use the
stored venue directly. Do not infer the conference year from the date.

After activation, run `bundle exec jekyll build` and open the site under a
nonempty base path. Follow Research → TARA → Research. Check the full title,
author emphasis, venue, abstract and outbound links. Compare the same viewport
at Tucson noon and midnight. Only Home should change. Verify the CV section
links with JavaScript enabled and the full text with JavaScript disabled.

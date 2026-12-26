# Horizon static interface

The eight pages use one Jekyll layout and static morning artwork. The original
portrait and social links come from site.author. The About illustrations stand
in for personal photos. The CV section index is the only JavaScript feature.

## Where to edit

[The layout](../_layouts/horizon.html) selects a [partial](../_includes/horizon/)
by page.view. [Navigation](../_data/horizon/navigation.yml) defines the five
main routes and the future scene modes. Detail pages inherit their section.

| View | URL | Source |
| --- | --- | --- |
| home | `/` | `_pages/home.md` and `_config.yml` |
| about | `/about/` | `_pages/about.md` includes news, personal text and captioned photos |
| research | `/publications/` | `_pages/publications.html` and [ordered paper permalinks](../_data/horizon/selected.yml) |
| project | `/publication/TARA`, `/publication/GLAD` | `_publications/*.md` supplies summary, venue, links and abstract |
| notes | `/notes/` | `_pages/notes.html` lists the blog collection, including external notes |
| lesson | `/blog/ripples/` | `_blog/ripples.md` |
| cv | `/cv/` | `_pages/cv.md` uses level-two headings with stable IDs |

[Styles](../assets/css/horizon.css) select desktop and mobile images from
`images/horizon/`. [The CV module](../assets/js/horizon/cv.js) builds links
from headings. The full CV remains readable with JavaScript disabled.

## Next step after review

[The interface declarations](interfaces.d.ts) reserve mountScene for a future
canvas renderer. The current scene is a decorative div. Keep the static fallback
and use the following lifecycle when adding the canvas.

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

Run from the repository root with PyYAML and the Jekyll dependencies installed.

```sh
python _horizon/check.py
bundle exec jekyll build --baseurl /preview
python _horizon/test_site.py _site /preview
```

The source checks cover the templates and content contracts. The build checks
cover all eight routes and local references. In Chromium at widths of 320, 390,
768 and 1280 pixels, the static pages passed navigation and overflow checks.
Recheck the portrait link, both papers, the lesson and CV section links after
layout changes.

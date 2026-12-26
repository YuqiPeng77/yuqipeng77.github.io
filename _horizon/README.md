# Horizon

The eight pages share a Jekyll layout. Home follows Tucson time. Other pages use fixed morning artwork. The original
portrait and social links come from site.author. The About illustrations stand
in for personal photos. To add photos, update src, alt and caption in _pages/about.md. Leave photos or news as [] to hide either list. The PDF linked from _pages/cv.md is the earlier version.

## Where to edit

[The layout](../_layouts/horizon.html) selects a [partial](../_includes/horizon/)
by page.view. [Navigation](../_data/horizon/navigation.yml) defines the five
main routes and the scene modes. Detail pages inherit their section.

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

## Homepage artwork

[Startup](../assets/js/horizon/index.js) mounts the [renderer](../assets/js/horizon/scene.js)
on Home only. [Solar position](../assets/js/horizon/solar.js) uses the NOAA
fractional-year approximation for Tucson (UTC−7 all year). The sun follows
a stylized arc in the available sky. It sets at an estimated altitude of −0.833°.
The scene refreshes every 30 seconds and on return to the page. No location
permission, external services or build dependencies are needed.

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
  Enter, Space and the left and right arrows provide keyboard equivalents. Focus the canvas and press P to pause or resume the reflection.
- Keep animation work bounded. Stop ambient motion for reduced motion and
  hidden documents. A morning scene redraws only for size changes, with no
  clock, gesture handlers or animation loop.
- Select `[data-cv-body]` and `[data-cv-index]` only on the CV. Missing optional
  data must leave the page readable. Use plain links even when motion is off.

## Review checks

Run from the repository root with PyYAML and the Jekyll dependencies installed.

```sh
python _horizon/check.py
node _horizon/test_sun.mjs  # Node 22.12+
bundle exec jekyll build --baseurl /preview
python _horizon/test_site.py _site /preview
python _horizon/test_browser.py _site  # Python Playwright with Chromium
```

The browser suite checks four Tucson times in a Tokyo browser timezone,
320, 390, 768 and 1280 pixel widths, touch and keyboard input, reduced motion,
navigation, the CV index and the fallback without JavaScript. Pass an existing
directory as a second argument to save screenshots. The site build excludes
the original template examples and sample PDFs. They remain in Git.

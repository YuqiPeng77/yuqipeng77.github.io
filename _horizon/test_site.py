"""Smoke-test generated Horizon pages. Run against the Jekyll output directory."""
from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import urlsplit, unquote


class Page(HTMLParser):
    """Collect output attributes even on void elements."""
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, name, attrs):
        self.tags.append((name, dict(attrs)))

    def values(self, name, attr):
        return [attrs[attr] for tag, attrs in self.tags if tag == name and attr in attrs]


def resolve(path):
    """Allow Pages-style extensionless publication links."""
    for candidate in (path / "index.html", path, path.with_suffix(".html")):
        if candidate.is_file():
            return candidate
    raise AssertionError(f"No built file for {path}")


root = Path(sys.argv[1])
base = sys.argv[2].rstrip("/") if len(sys.argv) > 2 else ""
routes = ["", "about", "publications", "notes", "cv", "publication/TARA",
          "publication/GLAD", "blog/ripples"]
for route in routes:
    path = resolve(root / route)
    page = Page(path)
    assert page.values("body", "data-view"), route or "home"
    assert page.values("div" if route else "canvas", "data-scene") == ["morning" if route else "tucson"], route
    assert sum(tag == "h1" for tag, _ in page.tags) == 1, route
    assert not page.values("canvas", "tabindex"), "Static artwork must not take focus"
    assert any(a.get("name") == "description" and a.get("content") for tag,a in page.tags if tag == "meta")
    links = page.values("a", "href")
    assert all(base + "/" + (r + "/" if r else "") in links for r in routes[:5])
    if route == "publications":
        assert all(base + "/" + paper in links for paper in routes[5:7])
    if route == "notes":
        assert base + "/blog/ripples/" in links
        assert len([url for url in links if "notion.site/" in url]) == 2
    if route == "cv":
        assert len(page.values("h2", "id")) == 8
    for link in links + page.values("img", "src") + page.values("link", "href") + page.values("script", "src"):
        url = urlsplit(link)
        if url.scheme or url.netloc or not url.path:
            continue
        assert url.path.startswith(base + "/"), (route, link)
        resolve(root / unquote(url.path[len(base)+1:]))
print(f"Verified {len(routes)} Horizon pages and their local references")

"""Check the Horizon draft against the Jekyll sources without building the site."""
from pathlib import Path
import re

import yaml

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def fields(path):
    """Read only the YAML header of an existing Jekyll document."""
    return yaml.safe_load(read(path).split("---", 2)[1])


def check():
    """Exercise the proposed template entry points and current content keys."""
    pages = yaml.safe_load(read("_data/horizon/navigation.yml"))
    assert [p["key"] for p in pages] == ["home", "about", "research", "notes", "cv"]
    assert [p["url"] for p in pages] == ["/", "/about/", "/publications/", "/notes/", "/cv/"]
    assert [p["key"] for p in pages if p["scene"] == "tucson"] == ["home"]
    for page in pages[1:]:
        assert page["scene"] == "morning", page

    layout = read("_layouts/horizon.html")
    for key in [p["key"] for p in pages] + ["project", "lesson"]:
        path = f"_includes/horizon/{key}.html"
        assert f"include horizon/{key}.html" in layout, key
        assert read(path).strip(), path
    for part in re.findall(r"include (horizon/[\w-]+\.html)", layout):
        assert (ROOT / "_includes" / part).is_file(), part

    author = yaml.safe_load(read("_config.yml"))["author"]
    assert (ROOT / "images" / author["avatar"]).is_file()
    for key in ("name", "email", "github", "linkedin", "googlescholar", "location", "employer"):
        assert author[key], key

    selected = yaml.safe_load(read("_data/horizon/selected.yml"))
    assert selected and len(selected) == len(set(selected))
    papers = [fields(path) for path in (ROOT / "_publications").glob("*.md")]
    for url in selected:
        matches = [p for p in papers if p["permalink"] == url]
        assert len(matches) == 1, url
        for field in ("title", "venue", "author", "paperurl"):
            assert matches[0][field], (url, field)
    for path in (ROOT / "_blog").iterdir():
        if path.is_file():
            note = fields(path)
            assert note["title"] and note["date"], path
            if "redirect_to" in note:
                assert note["redirect_to"].startswith("https://"), path
    print("Horizon contracts OK. Checked routes, template references, profile, selected papers and note headers.")


if __name__ == "__main__":
    check()

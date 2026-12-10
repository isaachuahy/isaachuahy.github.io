"""Check the links and search metadata in a production Jekyll build."""

import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree


class Page(HTMLParser):
    """Collect the rendered elements used by the crawl."""

    def __init__(self, html):
        super().__init__()
        self.ids = set()
        self.links = []
        self.assets = []
        self.canonicals = []
        self.descriptions = []
        self.byline = []
        self.schemas = []
        self.title = ""
        self.capture = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
            if attrs.get("rel") == "author":
                self.byline.append(attrs["href"])
        if tag == "link" and "href" in attrs:
            self.assets.append(attrs["href"])
            if attrs.get("rel") == "canonical":
                self.canonicals.append(attrs["href"])
        if tag == "img":
            self.assets.append(attrs["src"])
            for candidate in attrs.get("srcset", "").split(","):
                if candidate.strip():
                    self.assets.append(candidate.split()[0])
        if tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs["content"])
        if tag == "title" or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.capture = tag

    def handle_data(self, data):
        if self.capture == "title":
            self.title += data
        elif self.capture == "script":
            self.schemas.append(json.loads(data))

    def handle_endtag(self, tag):
        if tag == self.capture:
            self.capture = None


site = Path(__file__).resolve().parents[1] / "_site"
origin = "https://isaachua.com"
pages = {}
for file in site.rglob("*.html"):
    path = "/" + file.relative_to(site).as_posix()
    if file.name == "index.html":
        path = path[:-len("index.html")]
    pages[path] = Page(file.read_text())

assert "/" in pages, "Build the site before running this check"
assert not list(site.rglob("AGENTS.*")), "Repository instructions in build"
assert len({p.title for p in pages.values() if p.title}) == len(pages), "Missing or duplicate title"
descriptions = set()
graph = {}
for path, page in pages.items():
    address = origin + path
    assert page.canonicals == [address], (path, page.canonicals)
    assert len(page.descriptions) == 1 and page.descriptions[0].strip(), path
    descriptions.add(page.descriptions[0])
    graph[path] = set()
    for href in page.links + page.assets:
        url = urlsplit(urljoin(address, href))
        if url.netloc != urlsplit(origin).netloc:
            continue
        if url.path in pages:
            if href in page.links:
                graph[path].add(url.path)
            assert not url.fragment or url.fragment in pages[url.path].ids, (path, href)
        else:
            assert (site / url.path.lstrip("/")).is_file(), (path, href)
assert len(descriptions) == len(pages), "Duplicate page description"

reachable = set()
pending = ["/"]
while pending:
    path = pending.pop()
    if path not in reachable:
        reachable.add(path)
        pending.extend(graph[path] - reachable)
assert reachable == pages.keys(), ("Orphan pages", pages.keys() - reachable)

sitemap = ElementTree.parse(site / "sitemap.xml")
urls = [loc.text for loc in sitemap.findall(".//{*}loc")]
assert sorted(urls) == sorted(origin + path for path in pages), "Unexpected sitemap contents"
assert f"Sitemap: {origin}/sitemap.xml" in (site / "robots.txt").read_text().splitlines()

profile = next(item for item in pages["/"].schemas if item["@type"] == "ProfilePage")
person = profile["mainEntity"]
assert person["@type"] == "Person" and person["url"] == origin + "/"
assert set(person["sameAs"]) <= set(pages["/"].links), "Profile URLs differ from visible links"
entries = ElementTree.parse(site / "feed.xml").findall("{*}entry")
assert entries, "Missing feed entries"
for entry in entries:
    address = entry.find("{*}link[@rel='alternate']").attrib["href"]
    page = pages[urlsplit(address).path]
    article = next(item for item in page.schemas if item["@type"] == "BlogPosting")
    assert article["url"] == address == page.canonicals[0]
    assert article["author"]["name"] == entry.findtext("{*}author/{*}name") == person["name"]
    assert article["author"]["url"] == urljoin(address, page.byline[0]) == person["url"]

print(f"Verified {len(pages)} reachable pages, {len(urls)} sitemap URLs and {len(entries)} feed entries.")

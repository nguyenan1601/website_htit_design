"""
Sync content from the current htit.com.vn WordPress site into this Astro project.

  python scripts/sync-content.py            # data + assets
  python scripts/sync-content.py --no-assets

Outputs
  src/data/posts.json     news & announcements (WP REST /posts)
  src/data/tariffs.json   biểu cước (parsed from /tra-cuu-bieu-cuoc/)
  src/data/guides.json    tài liệu hướng dẫn (parsed from /tai-lieu-huong-dan/ + page 2)
  src/data/library.json   thư viện: videos, images, slides (VI + EN)
  public/...              every referenced image / PDF / video, mirrored at its
                          original path (wp-content/uploads/..., images/...)
                          so old absolute links keep working on the new site.
Requires: beautifulsoup4
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from html import unescape

from bs4 import BeautifulSoup

BASE = "https://htit.com.vn"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src", "data")
PUBLIC = os.path.join(ROOT, "public")
UA = {"User-Agent": "Mozilla/5.0 (compatible; htit-site-sync)"}
ASSETS: set[str] = set()

sys.stdout.reconfigure(encoding="utf-8")


def get(url: str) -> bytes:
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if attempt == 2:
                raise
            print("  retry", url, e)
            time.sleep(2)
    raise RuntimeError(url)


def soup(path: str) -> BeautifulSoup:
    return BeautifulSoup(get(BASE + path).decode("utf-8", "replace"), "html.parser")


def local(url: str | None) -> str | None:
    """Rewrite an htit.com.vn asset URL to a root-relative path and remember it."""
    if not url:
        return url
    url = url.strip()
    if url.startswith("//"):
        url = "https:" + url
    if url.startswith("/"):
        url = BASE + url
    p = urllib.parse.urlparse(url)
    if p.netloc not in ("htit.com.vn", "www.htit.com.vn"):
        return url
    if re.search(r"\.(png|jpe?g|webp|avif|gif|svg|pdf|mp4|pptx?|docx?|xlsx?)$", p.path, re.I):
        ASSETS.add(p.path)
        return p.path
    return p.path or "/"


def clean_text(s: str) -> str:
    return re.sub(r"\s+", " ", unescape(s or "")).strip()


# ---------------------------------------------------------------- posts
CATS = {}


def sync_posts():
    for c in json.loads(get(BASE + "/wp-json/wp/v2/categories?per_page=100")):
        CATS[c["id"]] = c["slug"]
    media = {}
    page = 1
    while True:
        try:
            batch = json.loads(get(f"{BASE}/wp-json/wp/v2/media?per_page=100&page={page}"))
        except Exception:  # noqa: BLE001
            break
        if not batch:
            break
        for m in batch:
            media[m["id"]] = m.get("source_url")
        page += 1
    posts = []
    for p in json.loads(get(BASE + "/wp-json/wp/v2/posts?per_page=100")):
        html = p["content"]["rendered"]
        s = BeautifulSoup(html, "html.parser")
        for tag in s.find_all(["img", "source"]):
            for attr in ("src", "data-src"):
                if tag.get(attr):
                    tag[attr] = local(tag[attr])
            for attr in ("srcset", "sizes"):
                if attr in tag.attrs:
                    del tag[attr]
            tag["loading"] = "lazy"
        for a in s.find_all("a", href=True):
            a["href"] = local(a["href"]) if "wp-content/uploads" in a["href"] else a["href"]
        for t in s.find_all(style=True):
            del t["style"]
        cats = [CATS.get(c, str(c)) for c in p.get("categories", [])]
        excerpt = clean_text(BeautifulSoup(p["excerpt"]["rendered"], "html.parser").get_text())
        excerpt = re.sub(r"\s*\[…\]|\s*\[&hellip;\]", "…", excerpt)
        posts.append(
            {
                "id": p["id"],
                "slug": urllib.parse.unquote(p["slug"]),
                "date": p["date"],
                "modified": p["modified"],
                "title": clean_text(p["title"]["rendered"]),
                "excerpt": excerpt,
                "image": local(media.get(p.get("featured_media"))),
                "categories": cats,
                "lang": "en" if cats == ["tin-tuc-en"] else "vi",
                "alsoEn": "tin-tuc-en" in cats,
                "content": str(s),
            }
        )
    posts.sort(key=lambda x: x["date"], reverse=True)
    dump("posts.json", posts)
    print("posts", len(posts))


# ---------------------------------------------------------------- tariffs
def field(block, label):
    for el in block.find_all(string=re.compile(label)):
        txt = clean_text(el.parent.get_text(" "))
        m = re.search(label + r"\s*:?\s*(.+)", txt)
        if m:
            return m.group(1).strip()
    return ""


def short_date(v: str) -> str:
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", v)
    if m:
        return f"{m.group(3)}/{m.group(2)}/{m.group(1)}"
    return v.split(" ")[0]


def sync_tariffs():
    s = soup("/tra-cuu-bieu-cuoc/")
    out = []
    for h3 in s.select("h3"):
        a = h3.find("a", href=re.compile("/bieu-cuoc/"))
        if not a:
            continue
        block = h3.parent
        while block and not block.find("a", href=re.compile(r"\.pdf$", re.I)):
            block = block.parent
        pdf = block.find("a", href=re.compile(r"\.pdf$", re.I))["href"] if block else None
        title = clean_text(a.get_text())
        out.append(
            {
                "title": title,
                "slug": a["href"].rstrip("/").split("/")[-1],
                "docNo": field(block, "Văn bản số"),
                "issued": short_date(field(block, "Ngày ban hành")),
                "effective": short_date(field(block, "Ngày hiệu lực")),
                "pdf": local(pdf),
                "lang": "en" if re.search(r"_EN$", title, re.I) else "vi",
            }
        )
    dump("tariffs.json", out)
    print("tariffs", len(out))


# ---------------------------------------------------------------- guides
def sync_guides():
    out = []
    for path in ("/tai-lieu-huong-dan/", "/tai-lieu-huong-dan/page/2/"):
        s = soup(path)
        for art in s.select("article"):
            a = art.select_one("h3 a[href*='/huong-dan/']")
            if not a:
                continue
            link = art.select_one(".ove-link a") or art.find("a", class_="link-pdf")
            pub = art.select_one("time.published")
            upd = art.select_one("time.wp-show-posts-updated")
            url = link["href"] if link else ""
            kind = "video" if re.search(r"youtu", url) else "pdf"
            out.append(
                {
                    "title": clean_text(a.get_text()),
                    "slug": a["href"].rstrip("/").split("/")[-1],
                    "date": clean_text(pub.get_text()) if pub else "",
                    "updated": (upd.get("datetime") or "")[:10] if upd else "",
                    "kind": kind,
                    "url": local(url) if kind == "pdf" else url,
                }
            )
    dump("guides.json", out)
    print("guides", len(out))


# ---------------------------------------------------------------- library
def sync_library():
    lib = {"videos": {"vi": [], "en": []}, "images": {"vi": [], "en": []}, "slides": []}
    for lang, path in (("vi", "/thu-vien/"), ("en", "/library/")):
        s = soup(path)
        for art in s.select("article"):
            btn = art.select_one("[data-video]")
            h2 = art.select_one("h2")
            if not btn or not h2:
                continue
            img = art.select_one("img")
            vid = btn["data-video"]
            m = re.search(r"embed/([\w-]{11})$", vid)
            lib["videos"][lang].append(
                {
                    "title": clean_text(h2.get_text()),
                    "youtube": m.group(1) if m else None,
                    "embed": vid,
                    "thumb": local(img["src"]) if img else None,
                }
            )
    for lang, path in (("vi", "/hinh-anh/"), ("en", "/media/")):
        s = soup(path)
        for img in s.select("img"):
            src = img.get("src", "")
            if "wp-content/uploads" in src and not re.search(r"bg-port|icon-port", src):
                full = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", src)
                lib["images"][lang].append({"src": local(src), "full": local(full)})
    s = soup("/slide/")
    main = s.find("main") or s
    for file in main.find_all("a", href=re.compile(r"^https?://htit\.com\.vn/.+\.pptx?$")):
        box = file.parent
        while box and not box.find("h4"):
            box = box.parent
        h4 = box.find("h4") if box else None
        img = box.find("img") if box else None
        lib["slides"].append(
            {
                "title": clean_text(h4.get_text()) if h4 else "",
                "file": local(file["href"]),
                "thumb": local(img["src"]) if img else None,
            }
        )
    dump("library.json", lib)
    print("library", {k: (len(v) if isinstance(v, list) else {a: len(b) for a, b in v.items()}) for k, v in lib.items()})


# ---------------------------------------------------------------- static theme assets
STATIC_ASSETS = [
    "/images/logo_header_invert.png", "/images/logo-footer.png", "/images/favicon.png",
    "/images/banner-slider1.jpg", "/images/banner-slider2.jpg",
    "/images/laidattau.jpg", "/images/docontainer.jpg", "/images/daochuyencontainer.jpg",
    "/images/neodau.jpg", "/images/buocdaytau.jpg", "/images/dich-vu-cam-dien-container-lanh.jpg",
    "/images/dich-vu-luu-bai.jpg", "/images/dich-vu-cong.jpg",
    "/images/about/img_about1.png", "/images/about/img_about2.png", "/images/about/img_about3.png",
    "/images/about/img_about4.png", "/images/about/img-about-company-bottom.jpg",
    "/images/about/img-about-company-histoty.png", "/images/about/img_about-featured.png",
    "/images/about/img_logictic1.jpg", "/images/about/img_logictic2.jpg", "/images/about/img_logictic3.jpg",
    "/images/home/kh-1.png", "/images/home/kh-2.png", "/images/home/kh-3.png",
    "/images/home/kh-4.png", "/images/home/kh-5.png", "/images/home/kh-6.png",
    "/images/home/videocangbien.mp4", "/images/service/img-contact.png",
]


def download_assets():
    ASSETS.update(STATIC_ASSETS)

    def one(path):
        dest = os.path.join(PUBLIC, *urllib.parse.unquote(path).lstrip("/").split("/"))
        if os.path.exists(dest) and os.path.getsize(dest) > 0:
            return "skip"
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        try:
            data = get(BASE + urllib.parse.quote(urllib.parse.unquote(path)))
        except Exception as e:  # noqa: BLE001
            print("  FAIL", path, e)
            return "fail"
        if not data:
            print("  EMPTY", path)  # the origin itself serves a zero-byte file
            return "empty"
        with open(dest, "wb") as f:
            f.write(data)
        return "ok"

    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(one, sorted(ASSETS)))
    print("assets", {k: res.count(k) for k in set(res)})


def repair_post_images():
    """A post whose featured image is missing or empty falls back to the first image in its body."""
    path = os.path.join(DATA, "posts.json")
    posts = json.load(open(path, encoding="utf-8"))

    def usable(url):
        if not url or not url.startswith("/"):
            return False
        f = os.path.join(PUBLIC, *urllib.parse.unquote(url).lstrip("/").split("/"))
        return os.path.exists(f) and os.path.getsize(f) > 0

    fixed = 0
    for p in posts:
        if usable(p.get("image")):
            continue
        body = [u for u in re.findall(r'src="(/[^"]+\.(?:jpe?g|png|webp))"', p.get("content", "")) if usable(u)]
        if body:
            p["image"] = body[0]
            fixed += 1
    if fixed:
        dump("posts.json", posts)
    print("post images repaired", fixed)


def dump(name, obj):
    os.makedirs(DATA, exist_ok=True)
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    sync_posts()
    sync_tariffs()
    sync_guides()
    sync_library()
    if "--no-assets" not in sys.argv:
        download_assets()
        repair_post_images()
        print("next: python scripts/make-variants.py  (responsive image sizes)")

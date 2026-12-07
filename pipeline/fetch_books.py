import json
import re
import time
from pathlib import Path
from typing import Any

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent
OUT_DIR = ROOT.parent / "web" / "public" / "books"
OUT_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "HakawatiLibrary/1.0 (https://github.com/hakawati)"}
WIKISOURCE_API = "https://ar.wikisource.org/w/api.php"

ENGLISH_BOOKS = [
    {
        "id": "the-great-gatsby",
        "gutenberg_id": 64317,
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "The complete classic novel of the Jazz Age, exploring ambition, love, and illusion.",
    },
    {
        "id": "alice-in-wonderland",
        "gutenberg_id": 11,
        "title": "Alice's Adventures in Wonderland",
        "author": "Lewis Carroll",
        "category": "classic",
        "voiceId": "clara",
        "voiceName": "Clara",
        "description": "The complete imaginative tale of Alice falling through a rabbit hole into a fantastical world.",
    },
    {
        "id": "sherlock-holmes",
        "gutenberg_id": 1661,
        "title": "The Adventures of Sherlock Holmes",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Twelve complete classic detective stories featuring Sherlock Holmes and Dr. Watson.",
    },
    {
        "id": "dorian-gray",
        "gutenberg_id": 174,
        "title": "The Picture of Dorian Gray",
        "author": "Oscar Wilde",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Oscar Wilde's complete philosophical novel about beauty, morality, and a haunting portrait.",
    },
    {
        "id": "frankenstein",
        "gutenberg_id": 84,
        "title": "Frankenstein",
        "author": "Mary Shelley",
        "category": "classic",
        "voiceId": "clara",
        "voiceName": "Clara",
        "description": "The complete gothic masterpiece on ambition, creation, and responsibility.",
    },
    {
        "id": "pride-and-prejudice",
        "gutenberg_id": 1342,
        "title": "Pride and Prejudice",
        "author": "Jane Austen",
        "category": "classic",
        "voiceId": "clara",
        "voiceName": "Clara",
        "description": "Jane Austen's complete timeless novel of manners, marriage, and character.",
    },
    {
        "id": "dracula",
        "gutenberg_id": 345,
        "title": "Dracula",
        "author": "Bram Stoker",
        "category": "classic",
        "voiceId": "andrew",
        "voiceName": "Andrew",
        "description": "The complete epistolary gothic horror novel of Count Dracula.",
    },
    {
        "id": "meditations",
        "gutenberg_id": 2680,
        "title": "Meditations",
        "author": "Marcus Aurelius",
        "category": "classic",
        "voiceId": "andrew",
        "voiceName": "Andrew",
        "description": "The complete private philosophical reflections of Roman Emperor Marcus Aurelius.",
    },
    {
        "id": "the-art-of-war",
        "gutenberg_id": 132,
        "title": "The Art of War",
        "author": "Sun Tzu",
        "category": "classic",
        "voiceId": "andrew",
        "voiceName": "Andrew",
        "description": "The complete ancient treatise on strategy, leadership, and wisdom.",
    },
    {
        "id": "a-tale-of-two-cities",
        "gutenberg_id": 98,
        "title": "A Tale of Two Cities",
        "author": "Charles Dickens",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Charles Dickens's complete historical novel set in London and Paris before and during the French Revolution.",
    },
    {
        "id": "sherlock-study-in-scarlet",
        "gutenberg_id": 244,
        "title": "A Study in Scarlet (Sherlock Holmes #1)",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "The very first Sherlock Holmes novel, introducing Dr. Watson and the mystery in Lauriston Gardens.",
    },
    {
        "id": "sherlock-sign-of-the-four",
        "gutenberg_id": 2097,
        "title": "The Sign of the Four (Sherlock Holmes #2)",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "The second Sherlock Holmes novel involving stolen Indian treasure and a secret pact.",
    },
    {
        "id": "sherlock-memoirs",
        "gutenberg_id": 834,
        "title": "The Memoirs of Sherlock Holmes",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Eleven classic Sherlock Holmes mysteries, culminating in The Final Problem.",
    },
    {
        "id": "sherlock-hound-of-baskervilles",
        "gutenberg_id": 2852,
        "title": "The Hound of the Baskervilles",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Sherlock Holmes investigates the legend of a diabolical hound haunting the Baskerville family.",
    },
    {
        "id": "sherlock-return",
        "gutenberg_id": 108,
        "title": "The Return of Sherlock Holmes",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Thirteen complete stories following Sherlock Holmes's dramatic return to London.",
    },
    {
        "id": "sherlock-valley-of-fear",
        "gutenberg_id": 3289,
        "title": "The Valley of Fear",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "The fourth and final full-length Sherlock Holmes novel, uncovering a secret society.",
    },
    {
        "id": "sherlock-his-last-bow",
        "gutenberg_id": 2350,
        "title": "His Last Bow",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "Eight later Sherlock Holmes stories, including his espionage mission on the eve of WWI.",
    },
    {
        "id": "sherlock-case-book",
        "gutenberg_id": 69700,
        "title": "The Case-Book of Sherlock Holmes",
        "author": "Arthur Conan Doyle",
        "category": "classic",
        "voiceId": "arthur",
        "voiceName": "Arthur",
        "description": "The final collection of twelve Sherlock Holmes short stories.",
    },
]

ARABIC_BOOKS = [
    {
        "id": "diwan-al-mutanabbi",
        "source_type": "author_poems",
        "page": "مؤلف:المتنبي",
        "title": "ديوان المتنبي",
        "author": "أبو الطيب المتنبي",
        "category": "poetry",
        "voiceId": "abu-altayyib",
        "voiceName": "أبو الطيب",
        "description": "الديوان الكامل لأبي الطيب المتنبي، مرتب قصيدةً بقصيدة للإلقاء الشعري العريق.",
    },
    {
        "id": "diwan-imru-al-qays",
        "source_type": "author_poems",
        "page": "مؤلف:امرؤ القيس",
        "title": "ديوان امرئ القيس",
        "author": "امرؤ القيس",
        "category": "poetry",
        "voiceId": "abu-altayyib",
        "voiceName": "أبو الطيب",
        "description": "ديوان ملك الشعراء الجاهليين امرئ القيس الكامل.",
    },
    {
        "id": "diwan-ahmed-shawqi",
        "source_type": "author_poems",
        "page": "مؤلف:أحمد شوقي",
        "title": "مختارات الشوقيات",
        "author": "أحمد شوقي",
        "category": "poetry",
        "voiceId": "abu-altayyib",
        "voiceName": "أبو الطيب",
        "description": "قصائد أمير الشعراء أحمد شوقي الكاملة من ديوان الشوقيات.",
    },
    {
        "id": "kalila-wa-dimna",
        "source_type": "subpages",
        "page": "كليلة ودمنة (الأميرية، 1937)",
        "title": "كليلة ودمنة",
        "author": "عبد الله بن المقفع",
        "category": "heritage",
        "voiceId": "shakir",
        "voiceName": "شاكر",
        "description": "الكتاب الكامل لحكايات كليلة ودمنة برواية وترجمة عبد الله بن المقفع.",
    },
    {
        "id": "al-bukhala",
        "source_type": "single_page",
        "page": "البخلاء",
        "title": "البخلاء",
        "author": "أبو عثمان الجاحظ",
        "category": "heritage",
        "voiceId": "shakir",
        "voiceName": "شاكر",
        "description": "الكتاب الكامل للجاحظ في طرائف البخلاء والأدب الساخر الاجتماعي.",
    },
    {
        "id": "hayy-ibn-yaqzan",
        "source_type": "single_page",
        "page": "حي بن يقظان",
        "title": "حي بن يقظان",
        "author": "ابن طفيل",
        "category": "novel",
        "voiceId": "abu-altayyib",
        "voiceName": "أبو الطيب",
        "description": "الرواية الفلسفية الكاملة لابن طفيل حول رحلة العقل البشري نحو المعرفة.",
    },
    {
        "id": "tawq-al-hamama",
        "source_type": "subpages",
        "page": "طوق الحمامة",
        "title": "طوق الحمامة في الألفة والألاف",
        "author": "ابن حزم الأندلسي",
        "category": "heritage",
        "voiceId": "salma",
        "voiceName": "سلمى",
        "description": "الكتاب الكامل لابن حزم الأندلسي في دراسة النفس الإنسانية والمحبة.",
    },
    {
        "id": "risalat-al-ghufran",
        "source_type": "subpages",
        "page": "رسالة الغفران",
        "title": "رسالة الغفران",
        "author": "أبو العلاء المعري",
        "category": "heritage",
        "voiceId": "abu-altayyib",
        "voiceName": "أبو الطيب",
        "description": "العمل الأدبي الكامل لأبي العلاء المعري بأجزائه ومقدمته.",
    },
    {
        "id": "muqaddimah-ibn-khaldun",
        "source_type": "subpages",
        "page": "مقدمة ابن خلدون",
        "title": "مقدمة ابن خلدون",
        "author": "عبد الرحمن بن خلدون",
        "category": "heritage",
        "voiceId": "hamdan",
        "voiceName": "حمدان",
        "description": "مقدمة ابن خلدون الكاملة في التاريخ وعلم العمران البشري.",
    },
    {
        "id": "alf-layla-wa-layla",
        "source_type": "subpages",
        "page": "ألف ليلة وليلة",
        "title": "ألف ليلة وليلة",
        "author": "التراث العربي",
        "category": "novel",
        "voiceId": "noor",
        "voiceName": "نور",
        "description": "حكايات ألف ليلة وليلة الكاملة بأجزائها المتتالية.",
    },
    {
        "id": "rihlat-ibn-battuta",
        "source_type": "subpages",
        "page": "تحفة النظار في غرائب الأمصار وعجائب الأسفار",
        "title": "رحلة ابن بطوطة",
        "author": "ابن بطوطة",
        "category": "heritage",
        "voiceId": "hamdan",
        "voiceName": "حمدان",
        "description": "تحفة النظار في غرائب الأمصار وعجائب الأسفار — مغامرات السفر الكاملة لابن بطوطة.",
    },
]


def strip_gutenberg(text: str) -> str:
    start_m = re.search(r"\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*", text, re.IGNORECASE)
    if start_m:
        text = text[start_m.end():]
    end_m = re.search(r"\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*", text, re.IGNORECASE)
    if end_m:
        text = text[:end_m.start()]
    return text.strip()


def split_paragraphs(block: str) -> list[str]:
    raw = re.split(r"\r?\n\s*\r?\n", block.strip())
    paras = []
    for p in raw:
        cleaned = re.sub(r"\s+", " ", p).strip()
        if len(cleaned) >= 2:
            paras.append(cleaned)
    return paras


def split_english_chapters(text: str) -> list[dict[str, Any]]:
    # Match common chapter / book / letter / roman numeral headings on standalone lines
    pattern = re.compile(
        r"(?m)^[ \t]*("
        r"(?:CHAPTER|Chapter|BOOK|Book|LETTER|Letter|PART|Part|ADVENTURE|Adventure)\s+[IVXLCDM0-9]+[^\r\n]{0,80}"
        r"|(?:[IVXLCDM]{1,6})\.?\s*(?:\r?\n)"
        r")"
    )
    matches = list(pattern.finditer(text))
    chapters: list[dict[str, Any]] = []

    if len(matches) >= 3:
        for i, m in enumerate(matches):
            title = re.sub(r"\s+", " ", m.group(1)).strip(" .:-")
            start = m.end()
            end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
            body = text[start:end].strip()
            paras = split_paragraphs(body)
            if len(paras) >= 2:
                chapters.append(
                    {
                        "id": f"ch-{len(chapters) + 1}",
                        "title": title or f"Chapter {len(chapters) + 1}",
                        "audioUrl": "",
                        "paragraphs": paras,
                    }
                )

    # Fallback: chunk by ~40 paragraphs per chapter if heading detection yielded too few
    if len(chapters) < 2:
        all_paras = split_paragraphs(text)
        chunk_size = 40
        chapters = []
        for i in range(0, len(all_paras), chunk_size):
            chunk = all_paras[i : i + chunk_size]
            if chunk:
                chapters.append(
                    {
                        "id": f"ch-{len(chapters) + 1}",
                        "title": f"Section {len(chapters) + 1}",
                        "audioUrl": "",
                        "paragraphs": chunk,
                    }
                )
    return chapters


def fetch_english_book(meta: dict[str, Any]) -> dict[str, Any] | None:
    gid = meta["gutenberg_id"]
    url = f"https://www.gutenberg.org/cache/epub/{gid}/pg{gid}.txt"
    print(f"[EN] Fetching {meta['title']} (pg{gid})...")
    r = requests.get(url, headers=HEADERS, timeout=30)
    r.raise_for_status()
    r.encoding = "utf-8"
    clean = strip_gutenberg(r.text)
    chapters = split_english_chapters(clean)
    return {
        "id": meta["id"],
        "title": meta["title"],
        "author": meta["author"],
        "language": "en",
        "category": meta["category"],
        "description": meta["description"],
        "voiceId": meta["voiceId"],
        "voiceName": meta["voiceName"],
        "chapters": chapters,
    }


def ws_parse(page: str, prop: str = "text") -> dict[str, Any]:
    r = requests.get(
        WIKISOURCE_API,
        params={"action": "parse", "page": page, "prop": prop, "format": "json"},
        headers=HEADERS,
        timeout=25,
    )
    r.raise_for_status()
    return r.json().get("parse", {})


def ws_subpages(prefix: str) -> list[str]:
    titles: list[str] = []
    apcontinue = None
    while True:
        params: dict[str, Any] = {
            "action": "query",
            "list": "allpages",
            "apprefix": prefix + "/",
            "aplimit": 500,
            "format": "json",
        }
        if apcontinue:
            params["apcontinue"] = apcontinue
        r = requests.get(WIKISOURCE_API, params=params, headers=HEADERS, timeout=25)
        r.raise_for_status()
        data = r.json()
        titles.extend(p["title"] for p in data.get("query", {}).get("allpages", []))
        apcontinue = data.get("continue", {}).get("apcontinue")
        if not apcontinue:
            break
    return titles


def clean_soup(html: str) -> BeautifulSoup:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup.select(
        "style, script, .mw-editsection, .noprint, .ws-noexport, table.headertemplate, .prp-page-qualityheader, sup.reference"
    ):
        tag.decompose()
    return soup


def extract_poetry_verses(html: str) -> list[dict[str, str]]:
    soup = clean_soup(html)
    verses: list[dict[str, str]] = []

    # Wikisource Arabic poetry commonly uses tables with 2 or 3 cells per row
    for tr in soup.find_all("tr"):
        cells = [td.get_text(" ", strip=True) for td in tr.find_all(["td", "th"])]
        cells = [c for c in cells if c and c not in ("*", "—", "-", "…")]
        if len(cells) == 2:
            verses.append({"sadr": cells[0], "ajuz": cells[1]})
        elif len(cells) == 3 and len(cells[1]) <= 3:
            verses.append({"sadr": cells[0], "ajuz": cells[2]})

    if verses:
        return verses

    # Fallback: poem div or paragraphs split by lines
    lines = [ln.strip() for ln in soup.get_text("\n").splitlines() if len(ln.strip()) > 8]
    for i in range(0, len(lines) - 1, 2):
        verses.append({"sadr": lines[i], "ajuz": lines[i + 1]})
    return verses


def extract_arabic_paragraphs(html: str) -> list[str]:
    soup = clean_soup(html)
    paras: list[str] = []
    for p in soup.find_all(["p", "dd"]):
        txt = re.sub(r"\s+", " ", p.get_text(" ", strip=True)).strip()
        if len(txt) >= 15:
            paras.append(txt)
    if not paras:
        for ln in soup.get_text("\n").splitlines():
            txt = re.sub(r"\s+", " ", ln).strip()
            if len(txt) >= 15:
                paras.append(txt)
    return paras


def fetch_arabic_book(meta: dict[str, Any]) -> dict[str, Any] | None:
    print(f"[AR] Fetching {meta['title']}...")
    chapters: list[dict[str, Any]] = []
    stype = meta["source_type"]

    if stype == "author_poems":
        parsed = ws_parse(meta["page"], "links")
        links = [
            l["*"]
            for l in parsed.get("links", [])
            if l.get("ns") == 0 and l.get("exists") is not None
        ]
        # Exclude obvious non-poem navigation links
        poem_titles = [t for t in links if not t.startswith("تصنيف:") and len(t) >= 5]
        print(f"   Found {len(poem_titles)} poems for {meta['title']}")
        for idx, ptitle in enumerate(poem_titles, start=1):
            try:
                phtml = ws_parse(ptitle, "text").get("text", {}).get("*", "")
                verses = extract_poetry_verses(phtml)
                if verses:
                    chapters.append(
                        {
                            "id": f"poem-{idx}",
                            "title": ptitle,
                            "audioUrl": "",
                            "verses": verses,
                        }
                    )
            except Exception as e:
                print(f"   Skip poem '{ptitle}': {e}")
            if idx % 20 == 0:
                print(f"   Fetched {idx}/{len(poem_titles)} poems...")
                time.sleep(0.2)

    elif stype == "subpages":
        subs = ws_subpages(meta["page"])
        print(f"   Found {len(subs)} subpages for {meta['title']}")
        for idx, stitle in enumerate(subs, start=1):
            try:
                shtml = ws_parse(stitle, "text").get("text", {}).get("*", "")
                paras = extract_arabic_paragraphs(shtml)
                if paras:
                    short_title = stitle.split("/", 1)[-1].strip() or stitle
                    chapters.append(
                        {
                            "id": f"ch-{idx}",
                            "title": short_title,
                            "audioUrl": "",
                            "paragraphs": paras,
                        }
                    )
            except Exception as e:
                print(f"   Skip subpage '{stitle}': {e}")

    elif stype == "single_page":
        html = ws_parse(meta["page"], "text").get("text", {}).get("*", "")
        paras = extract_arabic_paragraphs(html)
        chunk_size = 35
        for i in range(0, len(paras), chunk_size):
            chunk = paras[i : i + chunk_size]
            if chunk:
                chapters.append(
                    {
                        "id": f"ch-{len(chapters) + 1}",
                        "title": f"القسم {len(chapters) + 1}",
                        "audioUrl": "",
                        "paragraphs": chunk,
                    }
                )

    return {
        "id": meta["id"],
        "title": meta["title"],
        "author": meta["author"],
        "language": "ar",
        "category": meta["category"],
        "description": meta["description"],
        "voiceId": meta["voiceId"],
        "voiceName": meta["voiceName"],
        "chapters": chapters,
    }


def main() -> None:
    catalog: list[dict[str, Any]] = []

    for meta in ENGLISH_BOOKS:
        out_file = OUT_DIR / f"{meta['id']}.json"
        if out_file.exists():
            book = json.loads(out_file.read_text(encoding="utf-8"))
        else:
            book = fetch_english_book(meta)
            if book and book["chapters"]:
                out_file.write_text(json.dumps(book, ensure_ascii=False, indent=2), encoding="utf-8")
        if book and book["chapters"]:
            catalog.append(
                {
                    "id": book["id"],
                    "title": book["title"],
                    "author": book["author"],
                    "language": book["language"],
                    "category": book["category"],
                    "description": book["description"],
                    "voiceId": book["voiceId"],
                    "voiceName": book["voiceName"],
                    "chapterCount": len(book["chapters"]),
                }
            )
            print(f"   Saved {book['title']}: {len(book['chapters'])} chapters")

    for meta in ARABIC_BOOKS:
        out_file = OUT_DIR / f"{meta['id']}.json"
        if out_file.exists():
            book = json.loads(out_file.read_text(encoding="utf-8"))
        else:
            book = fetch_arabic_book(meta)
            if book and book["chapters"]:
                out_file.write_text(json.dumps(book, ensure_ascii=False, indent=2), encoding="utf-8")
        if book and book["chapters"]:
            catalog.append(
                {
                    "id": book["id"],
                    "title": book["title"],
                    "author": book["author"],
                    "language": book["language"],
                    "category": book["category"],
                    "description": book["description"],
                    "voiceId": book["voiceId"],
                    "voiceName": book["voiceName"],
                    "chapterCount": len(book["chapters"]),
                }
            )
            print(f"   Saved {book['title']}: {len(book['chapters'])} chapters")

    catalog_file = OUT_DIR / "catalog.json"
    catalog_file.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDone! Catalog saved with {len(catalog)} complete books -> {catalog_file}")


if __name__ == "__main__":
    main()

import json
import subprocess
import tempfile
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent
BOOKS_DIR = ROOT.parent / "web" / "public" / "books"
COVERS_DIR = ROOT.parent / "web" / "public" / "covers"
COVERS_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "HakawatiLibrary/1.0"}

# Mapping of book IDs to Gutenberg IDs or OpenLibrary/Wikimedia search titles
GUTENBERG_IDS = {
    "the-great-gatsby": 64317,
    "alice-in-wonderland": 11,
    "sherlock-holmes": 1661,
    "dorian-gray": 174,
    "frankenstein": 84,
    "pride-and-prejudice": 1342,
    "dracula": 345,
    "meditations": 2680,
    "the-art-of-war": 132,
    "a-tale-of-two-cities": 98,
    "sherlock-study-in-scarlet": 244,
    "sherlock-sign-of-the-four": 2097,
    "sherlock-memoirs": 834,
    "sherlock-hound-of-baskervilles": 2852,
    "sherlock-return": 108,
    "sherlock-valley-of-fear": 3289,
    "sherlock-his-last-bow": 2350,
    "sherlock-case-book": 69700,
}


def compress_to_webp(input_path: Path, output_path: Path) -> None:
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-vf",
        "scale=320:480:force_original_aspect_ratio=increase,crop=320:480",
        "-c:v",
        "libwebp",
        "-quality",
        "78",
        str(output_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def download_image(url: str, dest_webp: Path) -> bool:
    try:
        r = requests.get(url, headers=HEADERS, timeout=15)
        if r.status_code != 200 or len(r.content) < 2000:
            return False
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            tmp.write(r.content)
            tmp_path = Path(tmp.name)
        try:
            compress_to_webp(tmp_path, dest_webp)
            return dest_webp.exists() and dest_webp.stat().st_size > 1000
        finally:
            if tmp_path.exists():
                tmp_path.unlink()
    except Exception:
        return False


def fetch_openlibrary_cover(query: str, dest_webp: Path) -> bool:
    try:
        r = requests.get(
            "https://openlibrary.org/search.json",
            params={"q": query, "limit": 5},
            headers=HEADERS,
            timeout=15,
        )
        docs = r.json().get("docs", [])
        for doc in docs:
            cover_id = doc.get("cover_i")
            if cover_id:
                url = f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg"
                if download_image(url, dest_webp):
                    return True
    except Exception:
        pass
    return False


def main() -> None:
    catalog_path = BOOKS_DIR / "catalog.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))

    for item in catalog:
        bid = item["id"]
        dest_webp = COVERS_DIR / f"{bid}.webp"
        cover_rel = f"/covers/{bid}.webp"

        if dest_webp.exists() and dest_webp.stat().st_size > 1000:
            item["coverUrl"] = cover_rel
            continue

        ok = False
        if bid in GUTENBERG_IDS:
            gid = GUTENBERG_IDS[bid]
            ok = download_image(f"https://www.gutenberg.org/cache/epub/{gid}/pg{gid}.cover.medium.jpg", dest_webp)

        if not ok:
            ok = fetch_openlibrary_cover(f"{item['title']} {item['author']}", dest_webp)

        if not ok and item.get("language") == "ar":
            ok = fetch_openlibrary_cover(item["title"], dest_webp)

        if ok:
            item["coverUrl"] = cover_rel
            print(f"[OK] {item['title']} -> {dest_webp.stat().st_size // 1024} KB")
        else:
            print(f"[MISS] {item['title']} (will use minimalist typographic cover)")

        # Also update individual book json
        bfile = BOOKS_DIR / f"{bid}.json"
        if ok and bfile.exists():
            bdata = json.loads(bfile.read_text(encoding="utf-8"))
            bdata["coverUrl"] = cover_rel
            bfile.write_text(json.dumps(bdata, ensure_ascii=False, indent=2), encoding="utf-8")

    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Done updating catalog.json with compressed WebP covers!")


if __name__ == "__main__":
    main()

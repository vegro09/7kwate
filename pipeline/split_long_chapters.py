import json
from pathlib import Path

BOOKS_DIR = Path(__file__).resolve().parent.parent / "web" / "public" / "books"
MAX_CHAPTER_CHARS = 22000


def split_paragraphs_by_size(paragraphs: list[str], max_chars: int = MAX_CHAPTER_CHARS) -> list[list[str]]:
    chunks: list[list[str]] = []
    current: list[str] = []
    current_len = 0
    for p in paragraphs:
        if current_len + len(p) > max_chars and current:
            chunks.append(current)
            current = [p]
            current_len = len(p)
        else:
            current.append(p)
            current_len += len(p)
    if current:
        chunks.append(current)
    return chunks


def main() -> None:
    catalog_file = BOOKS_DIR / "catalog.json"
    catalog = json.loads(catalog_file.read_text(encoding="utf-8"))
    catalog_map = {c["id"]: c for c in catalog}

    for book_file in sorted(BOOKS_DIR.glob("*.json")):
        if book_file.name == "catalog.json":
            continue
        book = json.loads(book_file.read_text(encoding="utf-8"))
        if book.get("category") == "poetry":
            continue

        new_chapters = []
        changed = False
        for ch in book.get("chapters", []):
            paras = ch.get("paragraphs", [])
            total_chars = sum(len(p) for p in paras)
            # Keep already generated chapters untouched
            if ch.get("audioUrl") or total_chars <= MAX_CHAPTER_CHARS or not paras:
                new_chapters.append(ch)
                continue

            changed = True
            parts = split_paragraphs_by_size(paras, MAX_CHAPTER_CHARS)
            for idx, part in enumerate(parts, start=1):
                new_chapters.append(
                    {
                        "id": f"{ch['id']}-p{idx}",
                        "title": f"{ch['title']} ({idx}/{len(parts)})",
                        "audioUrl": "",
                        "paragraphs": part,
                    }
                )

        if changed:
            book["chapters"] = new_chapters
            book_file.write_text(json.dumps(book, ensure_ascii=False, indent=2), encoding="utf-8")
            if book["id"] in catalog_map:
                catalog_map[book["id"]]["chapterCount"] = len(new_chapters)
            print(f"Split long chapters in {book['id']} -> {len(new_chapters)} chapters")

    catalog_file.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

import asyncio
import json
import re
from pathlib import Path

from fetch_books import split_english_chapters, split_paragraphs
from generate_audio import generate_for_book

ROOT = Path(__file__).resolve().parent
MY_BOOKS_DIR = ROOT / "my_books"
BOOKS_DIR = ROOT.parent / "web" / "public" / "books"


def slugify(name: str) -> str:
    s = re.sub(r"[^\w\u0600-\u06FF-]+", "-", name.strip().lower()).strip("-")
    return s or "local-book"


def detect_language(text: str) -> str:
    ar_chars = len(re.findall(r"[\u0600-\u06FF]", text[:2000]))
    return "ar" if ar_chars > 100 else "en"


def read_txt(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="ignore")


def import_all() -> list[str]:
    catalog_path = BOOKS_DIR / "catalog.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8")) if catalog_path.exists() else []
    existing_ids = {item["id"] for item in catalog}
    imported_ids: list[str] = []

    for file in sorted(MY_BOOKS_DIR.iterdir()):
        if not file.is_file() or file.suffix.lower() not in (".txt",):
            continue

        title = file.stem
        book_id = slugify(title)
        text = read_txt(file)
        if not text.strip():
            continue

        lang = detect_language(text)
        if lang == "en":
            chapters = split_english_chapters(text)
        else:
            paras = split_paragraphs(text)
            chapters = [
                {
                    "id": f"ch-{i // 35 + 1}",
                    "title": f"القسم {i // 35 + 1}",
                    "audioUrl": "",
                    "paragraphs": paras[i : i + 35],
                }
                for i in range(0, len(paras), 35)
            ]

        voice_id = "shakir" if lang == "ar" else "arthur"
        voice_name = "شاكر" if lang == "ar" else "Arthur"

        book_data = {
            "id": book_id,
            "title": title,
            "author": "مكتبتي الشخصية",
            "language": lang,
            "category": "novel" if lang == "ar" else "classic",
            "description": f"كتاب محلي مستورد: {title}",
            "voiceId": voice_id,
            "voiceName": voice_name,
            "chapters": chapters,
        }

        (BOOKS_DIR / f"{book_id}.json").write_text(
            json.dumps(book_data, ensure_ascii=False, indent=2), encoding="utf-8"
        )

        if book_id not in existing_ids:
            catalog.append(
                {
                    "id": book_id,
                    "title": title,
                    "author": book_data["author"],
                    "language": lang,
                    "category": book_data["category"],
                    "description": book_data["description"],
                    "voiceId": voice_id,
                    "voiceName": voice_name,
                    "chapterCount": len(chapters),
                    "totalDurationSec": max(60, len(text.split()) // 2),
                }
            )
            existing_ids.add(book_id)

        imported_ids.append(book_id)
        print(f"Imported '{title}' ({lang}, {len(chapters)} chapters) -> {book_id}")

    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
    return imported_ids


if __name__ == "__main__":
    ids = import_all()
    for bid in ids:
        asyncio.run(generate_for_book(bid, concurrency=4))

import argparse
import asyncio
import json
import re
import subprocess
import tempfile
import uuid
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent
VOICES_FILE = ROOT / "voices.json"
BOOKS_DIR = ROOT.parent / "web" / "public" / "books"
AUDIO_DIR = ROOT.parent / "web" / "public" / "audio"
MAX_CHUNK_CHARS = 2500
CONCURRENCY = 1


def load_voices() -> dict:
    with open(VOICES_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def find_voice(voice_id: str) -> dict:
    voices = load_voices()
    for group in ("arabic", "english"):
        for v in voices.get(group, []):
            if v["id"] == voice_id:
                return v
    raise ValueError(f"Unknown voice id: {voice_id}")


def clean_tts_text(text: str) -> str:
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    text = re.sub(r"[<>&\[\]{}*_~`^|\\]", " ", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def format_poetry_text(verses: list[dict[str, str]]) -> str:
    lines: list[str] = []
    for v in verses:
        sadr = v.get("sadr", "").strip()
        ajuz = v.get("ajuz", "").strip()
        if sadr and ajuz:
            lines.append(f"{sadr}، {ajuz}.")
        elif sadr:
            lines.append(f"{sadr}.")
    return "\n".join(lines)


def split_text_chunks(text: str, max_chars: int = MAX_CHUNK_CHARS) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    chunks: list[str] = []
    current: list[str] = []
    current_len = 0
    for para in text.split("\n"):
        para = para.strip()
        if not para:
            continue
        if current_len + len(para) + 1 > max_chars and current:
            chunks.append("\n".join(current))
            current = [para]
            current_len = len(para)
        else:
            current.append(para)
            current_len += len(para) + 1
    if current:
        chunks.append("\n".join(current))
    return chunks


def concat_and_compress(input_files: list[Path], output_path: Path, bitrate: str = "48k") -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if len(input_files) == 1:
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            str(input_files[0]),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-b:a",
            bitrate,
            str(output_path),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return

    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False, encoding="utf-8") as lst:
        for f in input_files:
            escaped = str(f).replace("'", "'\\''")
            lst.write(f"file '{escaped}'\n")
        list_path = Path(lst.name)

    try:
        cmd = [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(list_path),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-b:a",
            bitrate,
            str(output_path),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        if list_path.exists():
            list_path.unlink()


async def synthesize_chunk_with_retry(
    chunk: str,
    voice: str,
    rate: str,
    pitch: str,
    tmp_path: Path,
    retries: int = 3,
    timeout_sec: int = 45,
) -> None:
    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(
                text=chunk,
                voice=voice,
                rate=rate,
                pitch=pitch,
            )
            await asyncio.wait_for(communicate.save(str(tmp_path)), timeout=timeout_sec)
            if tmp_path.exists() and tmp_path.stat().st_size > 200:
                return
        except Exception as e:
            if tmp_path.exists():
                tmp_path.unlink()
            if attempt == retries:
                raise e
            await asyncio.sleep(1.5 * attempt)


async def synthesize_to_mp3(
    text: str,
    voice_id: str,
    output_path: Path,
    is_poetry: bool = False,
    sem: asyncio.Semaphore | None = None,
) -> None:
    voice_cfg = find_voice(voice_id)
    style = voice_cfg.get("poetry" if is_poetry and "poetry" in voice_cfg else "prose", {})
    rate = style.get("rate", "+0%")
    pitch = style.get("pitch", "+0Hz")

    chunks = split_text_chunks(clean_tts_text(text))
    tmp_dir = Path(tempfile.gettempdir())
    tmp_files = [tmp_dir / f"hakawati_{uuid.uuid4().hex}.mp3" for _ in chunks]

    async def run_chunk(chunk_text: str, out_tmp: Path) -> None:
        if sem:
            async with sem:
                await synthesize_chunk_with_retry(chunk_text, voice_cfg["voice"], rate, pitch, out_tmp)
        else:
            await synthesize_chunk_with_retry(chunk_text, voice_cfg["voice"], rate, pitch, out_tmp)

    try:
        await asyncio.gather(*(run_chunk(c, f) for c, f in zip(chunks, tmp_files)))
        await asyncio.to_thread(concat_and_compress, tmp_files, output_path)
    finally:
        for f in tmp_files:
            try:
                if f.exists():
                    f.unlink()
            except OSError:
                pass


async def process_chapter(
    sem: asyncio.Semaphore,
    book_id: str,
    ch: dict,
    idx: int,
    total: int,
    voice_id: str,
    is_poetry: bool,
) -> bool:
    out_rel = f"/audio/{book_id}/{ch['id']}.mp3"
    out_abs = AUDIO_DIR / book_id / f"{ch['id']}.mp3"

    if out_abs.exists() and out_abs.stat().st_size > 1000:
        if ch.get("audioUrl") != out_rel:
            ch["audioUrl"] = out_rel
            return True
        return False

    if ch.get("verses"):
        text = format_poetry_text(ch["verses"])
    elif ch.get("paragraphs"):
        text = "\n\n".join(ch["paragraphs"])
    else:
        return False

    text = clean_tts_text(text)
    if not text:
        return False

    try:
        await synthesize_to_mp3(text, voice_id, out_abs, is_poetry=is_poetry, sem=sem)
        ch["audioUrl"] = out_rel
        print(f"  [{idx}/{total}] {ch['title']} -> {out_abs.stat().st_size // 1024} KB")
        return True
    except Exception as e:
        print(f"  [ERROR] {ch['title']}: {e}")
        return False


async def generate_for_book(
    book_id: str,
    limit: int | None = None,
    voice_override: str | None = None,
    concurrency: int = CONCURRENCY,
) -> None:
    book_file = BOOKS_DIR / f"{book_id}.json"
    if not book_file.exists():
        print(f"Book file not found: {book_file}")
        return

    book = json.loads(book_file.read_text(encoding="utf-8"))
    voice_id = voice_override or book.get("voiceId") or ("abu-altayyib" if book["language"] == "ar" else "arthur")
    is_poetry = book.get("category") == "poetry"
    chapters = book.get("chapters", [])
    target_chapters = chapters[:limit] if limit else chapters

    print(f"Generating audio for '{book['title']}' ({len(target_chapters)}/{len(chapters)} chapters, concurrency={concurrency}) with voice '{voice_id}'...")
    sem = asyncio.Semaphore(concurrency)

    tasks = [
        process_chapter(sem, book_id, ch, idx, len(target_chapters), voice_id, is_poetry)
        for idx, ch in enumerate(target_chapters, start=1)
    ]
    results = await asyncio.gather(*tasks)

    if any(results):
        book_file.write_text(json.dumps(book, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Updated {book_file}")


async def generate_all(limit: int | None = None, lang: str | None = None, concurrency: int = CONCURRENCY) -> None:
    catalog_file = BOOKS_DIR / "catalog.json"
    if not catalog_file.exists():
        print("catalog.json not found. Run fetch_books.py first.")
        return
    catalog = json.loads(catalog_file.read_text(encoding="utf-8"))
    for item in catalog:
        if lang and item.get("language") != lang:
            continue
        await generate_for_book(item["id"], limit=limit, concurrency=concurrency)


def main() -> None:
    parser = argparse.ArgumentParser(description="Hakawati Fast Parallel Audio Generator")
    parser.add_argument("--book", type=str, help="Book ID to generate audio for")
    parser.add_argument("--all", action="store_true", help="Generate audio for all books in catalog")
    parser.add_argument("--lang", type=str, choices=["ar", "en"], default=None, help="Filter by language (ar or en)")
    parser.add_argument("--limit", type=int, default=None, help="Max chapters per book (omit for complete book)")
    parser.add_argument("--voice", type=str, default=None, help="Override voice ID from voices.json")
    parser.add_argument("--concurrency", type=int, default=CONCURRENCY, help="Parallel chapters (default 6)")
    args = parser.parse_args()

    if args.book:
        asyncio.run(generate_for_book(args.book, limit=args.limit, voice_override=args.voice, concurrency=args.concurrency))
    elif args.all:
        asyncio.run(generate_all(limit=args.limit, lang=args.lang, concurrency=args.concurrency))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()

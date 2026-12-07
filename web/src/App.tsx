import React, { useEffect, useState } from "react";
import { Moon, Sun } from "./components/Icons";
import { Book, BookSummary, Chapter } from "./types";
import { Library } from "./pages/Library";
import { BookDetail } from "./pages/BookDetail";
import { AudioPlayer } from "./components/AudioPlayer";
import { InstallModal } from "./components/InstallModal";
import { QuickWidget } from "./components/QuickWidget";

export const App: React.FC = () => {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("hakawati_theme") as "light" | "dark") || "dark";
  });
  const [catalog, setCatalog] = useState<BookSummary[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  const [playingBook, setPlayingBook] = useState<Book | null>(null);
  const [playingChapter, setPlayingChapter] = useState<Chapter | null>(null);
  const [playback, setPlayback] = useState<{
    currentTime: number;
    duration: number;
    speechCharIndex?: number;
  }>({ currentTime: 0, duration: 0 });
  const [favoriteBookId, setFavoriteBookId] = useState<string | null>(() => {
    return localStorage.getItem("hakawati_favorite_book");
  });

  const toggleFavorite = (bookId: string) => {
    const next = favoriteBookId === bookId ? null : bookId;
    setFavoriteBookId(next);
    if (next) {
      localStorage.setItem("hakawati_favorite_book", next);
    } else {
      localStorage.removeItem("hakawati_favorite_book");
    }
  };

  const quickPlayBook = async (bookId: string) => {
    setLoadingBook(true);
    try {
      const res = await fetch(`/books/${bookId}.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const fullBook: Book = await res.json();
        setSelectedBook(fullBook);
        const rawLast = localStorage.getItem(`hakawati_last_${bookId}`);
        let targetChapter = fullBook.chapters[0];
        if (rawLast) {
          try {
            const parsed = JSON.parse(rawLast);
            targetChapter = fullBook.chapters.find((c) => c.id === parsed.chapterId) || targetChapter;
          } catch {
            // ignore
          }
        }
        if (targetChapter) {
          handlePlayChapter(fullBook, targetChapter);
        }
      }
    } finally {
      setLoadingBook(false);
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("hakawati_theme", theme);
  }, [theme]);

  useEffect(() => {
    fetch(`/books/catalog.json?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: BookSummary[]) => setCatalog(data))
      .catch(() => setCatalog([]))
      .finally(() => setLoadingCatalog(false));
  }, []);

  const openBookById = async (bookId: string) => {
    setLoadingBook(true);
    try {
      const res = await fetch(`/books/${bookId}.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const fullBook: Book = await res.json();
        setSelectedBook(fullBook);
      }
    } finally {
      setLoadingBook(false);
    }
  };

  const handlePlayChapter = (book: Book, chapter: Chapter) => {
    setPlayingBook(book);
    setPlayingChapter(chapter);
  };

  const handleChapterEnd = () => {
    if (!playingBook || !playingChapter) return;
    const idx = playingBook.chapters.findIndex((c) => c.id === playingChapter.id);
    if (idx >= 0 && idx + 1 < playingBook.chapters.length) {
      setPlayingChapter(playingBook.chapters[idx + 1]);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Minimalist Top Bar */}
      <nav
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "16px 0",
          position: "sticky",
          top: 0,
          backgroundColor: "var(--bg)",
          zIndex: 40,
        }}
      >
        <div
          className="container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <button
            onClick={() => setSelectedBook(null)}
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "10px",
            }}
          >
            <span className="font-poetry" style={{ fontSize: "26px", fontWeight: 700 }}>
              حكواتي
            </span>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              مكتبة الكتب الصوتية
            </span>
          </button>

          <button
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            aria-label="تبديل المظهر"
            style={{
              padding: "8px",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        {loadingBook ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)" }}>
            جاري تحميل الكتاب الكامل...
          </div>
        ) : selectedBook ? (
          <BookDetail
            book={selectedBook}
            activeChapter={playingChapter}
            playback={playback}
            onBack={() => setSelectedBook(null)}
            onPlayChapter={(ch) => handlePlayChapter(selectedBook, ch)}
            onSwitchBook={openBookById}
          />
        ) : (
          <div className="container" style={{ paddingTop: "24px" }}>
            <QuickWidget
              books={catalog}
              favoriteBookId={favoriteBookId}
              onQuickPlay={quickPlayBook}
            />
            <Library
              books={catalog}
              loading={loadingCatalog}
              favoriteBookId={favoriteBookId}
              onToggleFavorite={toggleFavorite}
              onSelectBook={(b) => openBookById(b.id)}
            />
          </div>
        )}
      </main>

      <AudioPlayer
        book={playingBook}
        chapter={playingChapter}
        onChapterEnd={handleChapterEnd}
        onProgress={(currentTime, duration, speechCharIndex) =>
          setPlayback({ currentTime, duration, speechCharIndex })
        }
      />
      <InstallModal />
    </div>
  );
};

export default App;

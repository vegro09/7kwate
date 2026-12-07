import React, { useMemo, useState } from "react";
import { Search, Headphones, BookOpen } from "../components/Icons";
import { BookSummary } from "../types";
import { CATEGORY_LABELS } from "../data/books";

function formatBookDuration(sec?: number): string {
  if (!sec || sec <= 0) return "";
  const totalMins = Math.max(1, Math.round(sec / 60));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins} د`;
  if (mins === 0) return `${hours} س`;
  return `${hours} س ${mins} د`;
}

interface LibraryProps {
  books: BookSummary[];
  loading: boolean;
  favoriteBookId?: string | null;
  onToggleFavorite?: (bookId: string) => void;
  onSelectBook: (book: BookSummary) => void;
}

export const Library: React.FC<LibraryProps> = ({
  books,
  loading,
  favoriteBookId,
  onToggleFavorite,
  onSelectBook,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      const matchesCat = category === "all" || b.category === category;
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [books, query, category]);

  return (
    <div className="container" style={{ paddingTop: "32px", paddingBottom: "120px" }}>
      {/* Search Bar */}
      <div
        style={{
          position: "relative",
          marginBottom: "24px",
        }}
      >
        <Search
          size={18}
          style={{
            position: "absolute",
            right: "14px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-muted)",
          }}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن كتاب أو مؤلف..."
          style={{
            width: "100%",
            padding: "12px 42px 12px 16px",
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
            fontSize: "15px",
            outline: "none",
          }}
        />
      </div>

      {/* Category Filter */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "32px",
        }}
      >
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
          const active = category === key;
          return (
            <button
              key={key}
              onClick={() => setCategory(key)}
              style={{
                padding: "6px 14px",
                borderRadius: "20px",
                fontSize: "13px",
                border: "1px solid var(--border)",
                backgroundColor: active ? "var(--accent)" : "transparent",
                color: active ? "var(--accent-text)" : "var(--text-muted)",
                transition: "all 0.15s ease",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Books Grid */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
          جاري تحميل المكتبة...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
          لا توجد كتب مطابقة لبحثك.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "16px",
          }}
        >
          {filtered.map((book) => (
            <article
              key={book.id}
              onClick={() => onSelectBook(book)}
              style={{
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "10px",
                padding: "20px",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "14px",
                transition: "background-color 0.15s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--surface-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "var(--surface)";
              }}
            >
              <div>
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "2 / 3",
                    borderRadius: "6px",
                    overflow: "hidden",
                    marginBottom: "14px",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--bg)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  ) : (
                    <div
                      className={
                        book.category === "poetry"
                          ? "font-poetry"
                          : book.language === "en"
                            ? "font-en-serif"
                            : ""
                      }
                      style={{
                        padding: "16px",
                        textAlign: "center",
                        fontSize: "20px",
                        fontWeight: 700,
                        color: "var(--text-muted)",
                      }}
                    >
                      {book.title}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "12px",
                    color: "var(--text-muted)",
                    marginBottom: "8px",
                  }}
                >
                  <span>{CATEGORY_LABELS[book.category] || book.category}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span>{book.language === "ar" ? "العربية" : "English"}</span>
                    {onToggleFavorite && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(book.id);
                        }}
                        title="تثبيت ككتابي المفضل"
                        style={{
                          fontSize: "14px",
                          color: favoriteBookId === book.id ? "var(--text)" : "var(--text-muted)",
                        }}
                      >
                        {favoriteBookId === book.id ? "★" : "☆"}
                      </button>
                    )}
                  </div>
                </div>
                <h2
                  className={
                    book.category === "poetry"
                      ? "font-poetry"
                      : book.language === "en"
                        ? "font-en-serif"
                        : ""
                  }
                  style={{
                    fontSize: book.category === "poetry" ? "22px" : "18px",
                    fontWeight: 600,
                    marginBottom: "4px",
                    direction: book.language === "en" ? "ltr" : "rtl",
                    textAlign: book.language === "en" ? "left" : "right",
                  }}
                >
                  {book.title}
                </h2>
                <div
                  style={{
                    fontSize: "13px",
                    color: "var(--text-muted)",
                    direction: book.language === "en" ? "ltr" : "rtl",
                    textAlign: book.language === "en" ? "left" : "right",
                  }}
                >
                  {book.author}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "12px",
                  borderTop: "1px solid var(--border)",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Headphones size={14} />
                  {book.voiceName}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <BookOpen size={14} />
                  {book.chapterCount} {book.category === "poetry" ? "قصيدة" : "فصل"}
                  {book.totalDurationSec ? ` · ${formatBookDuration(book.totalDurationSec)}` : ""}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

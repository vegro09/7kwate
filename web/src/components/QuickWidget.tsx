import React from "react";
import { Play, Headphones } from "./Icons";
import { BookSummary } from "../types";

interface QuickWidgetProps {
  books: BookSummary[];
  favoriteBookId: string | null;
  onQuickPlay: (bookId: string) => void;
}

export const QuickWidget: React.FC<QuickWidgetProps> = ({
  books,
  favoriteBookId,
  onQuickPlay,
}) => {
  if (books.length === 0) return null;

  // Find either favorite book or the most recently listened book
  let targetBook: BookSummary | undefined;
  let lastChapterTitle: string | null = null;

  if (favoriteBookId) {
    targetBook = books.find((b) => b.id === favoriteBookId);
  }

  if (!targetBook) {
    for (const b of books) {
      const raw = localStorage.getItem(`hakawati_last_${b.id}`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          targetBook = b;
          lastChapterTitle = parsed.chapterTitle || null;
          break;
        } catch {
          // ignore
        }
      }
    }
  } else {
    const raw = localStorage.getItem(`hakawati_last_${targetBook.id}`);
    if (raw) {
      try {
        lastChapterTitle = JSON.parse(raw).chapterTitle || null;
      } catch {
        // ignore
      }
    }
  }

  if (!targetBook) {
    targetBook = books[0];
  }

  return (
    <section
      style={{
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "12px",
        padding: "16px 20px",
        marginBottom: "28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: 0, flex: 1 }}>
        {targetBook.coverUrl ? (
          <img
            src={targetBook.coverUrl}
            alt={targetBook.title}
            style={{
              width: "46px",
              height: "68px",
              objectFit: "cover",
              borderRadius: "6px",
              border: "1px solid var(--border)",
              flexShrink: 0,
            }}
          />
        ) : (
          <div
            style={{
              width: "46px",
              height: "68px",
              borderRadius: "6px",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Headphones size={18} />
          </div>
        )}

        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "2px" }}>
            {favoriteBookId === targetBook.id ? "كتابي المفضل ★" : "متابعة الاستماع السريع"}
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {targetBook.title}
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "var(--text-muted)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {lastChapterTitle ? `توقفت عند: ${lastChapterTitle}` : targetBook.author}
          </div>
        </div>
      </div>

      <button
        onClick={() => onQuickPlay(targetBook!.id)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 18px",
          borderRadius: "8px",
          backgroundColor: "var(--accent)",
          color: "var(--accent-text)",
          fontSize: "13px",
          fontWeight: 600,
          flexShrink: 0,
        }}
      >
        <Play size={14} />
        <span>استمع الآن</span>
      </button>
    </section>
  );
};

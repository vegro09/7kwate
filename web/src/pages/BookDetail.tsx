import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Play, Download, Check, Languages } from "../components/Icons";
import { Book, Chapter } from "../types";
import { resolveAudioUrl } from "../utils/audio";

interface BookDetailProps {
  book: Book;
  activeChapter: Chapter | null;
  playback: {
    currentTime: number;
    duration: number;
    speechCharIndex?: number;
  };
  onBack: () => void;
  onPlayChapter: (chapter: Chapter) => void;
  onSwitchBook: (bookId: string) => void;
}

export const BookDetail: React.FC<BookDetailProps> = ({
  book,
  activeChapter,
  playback,
  onBack,
  onPlayChapter,
  onSwitchBook,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<Chapter>(book.chapters[0]);
  const [savedOffline, setSavedOffline] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedChapter(book.chapters[0]);
  }, [book.id]);

  // Read book progress & last stopped chapter
  const progressInfo = useMemo(() => {
    let completedCount = 0;
    for (const ch of book.chapters) {
      if (localStorage.getItem(`hakawati_done_${book.id}_${ch.id}`) === "1") {
        completedCount++;
      }
    }
    let lastChapter: Chapter | null = null;
    let lastPosSec = 0;
    const rawLast = localStorage.getItem(`hakawati_last_${book.id}`);
    if (rawLast) {
      try {
        const parsed = JSON.parse(rawLast);
        lastChapter = book.chapters.find((c) => c.id === parsed.chapterId) || null;
        if (lastChapter) {
          lastPosSec = parseFloat(localStorage.getItem(`hakawati_pos_${book.id}_${lastChapter.id}`) || "0") || 0;
        }
      } catch {
        lastChapter = null;
      }
    }
    const percent = book.chapters.length > 0 ? Math.round((completedCount / book.chapters.length) * 100) : 0;
    return { completedCount, percent, lastChapter, lastPosSec };
  }, [book.id, activeChapter?.id, playback.currentTime]);

  const formatPos = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const isPlayingSelected = activeChapter?.id === selectedChapter.id;

  // Compute weighted word ranges for live highlighting
  const wordTimeline = useMemo(() => {
    const words: { word: string; startWeight: number; endWeight: number; charStart: number }[] = [];
    let totalWeight = 0;
    let charCursor = 0;

    const pushWords = (text: string) => {
      const tokens = text.split(/\s+/).filter(Boolean);
      for (const w of tokens) {
        // Strip Arabic diacritics when estimating spoken duration
        const baseChars = w.replace(/[\u064B-\u065F\u0670]/g, "").length;
        const pauseWeight = /[،,]$/.test(w) ? 2.5 : /[.!؟?;:]$/.test(w) ? 4.5 : 0;
        const weight = Math.max(2, baseChars) + pauseWeight;
        words.push({
          word: w,
          startWeight: totalWeight,
          endWeight: totalWeight + weight,
          charStart: charCursor,
        });
        totalWeight += weight;
        charCursor += w.length + 1;
      }
    };

    if (selectedChapter.verses) {
      for (const v of selectedChapter.verses) {
        pushWords(v.sadr);
        pushWords(v.ajuz);
      }
    } else if (selectedChapter.paragraphs) {
      for (const p of selectedChapter.paragraphs) {
        pushWords(p);
      }
    }

    return { words, totalWeight };
  }, [selectedChapter.id]);

  const activeWordIndex = useMemo(() => {
    if (!isPlayingSelected || wordTimeline.words.length === 0) return -1;

    if (typeof playback.speechCharIndex === "number") {
      const idx = wordTimeline.words.findIndex(
        (w, i) =>
          playback.speechCharIndex! >= w.charStart &&
          (i === wordTimeline.words.length - 1 ||
            playback.speechCharIndex! < wordTimeline.words[i + 1].charStart)
      );
      return idx;
    }

    if (playback.duration > 0) {
      const ratio = Math.min(1, Math.max(0, playback.currentTime / playback.duration));
      const targetWeight = ratio * wordTimeline.totalWeight;
      return wordTimeline.words.findIndex(
        (w) => targetWeight >= w.startWeight && targetWeight <= w.endWeight
      );
    }

    return -1;
  }, [isPlayingSelected, playback.currentTime, playback.duration, playback.speechCharIndex, wordTimeline]);

  const renderHighlightedText = (text: string, startWordOffset: number) => {
    const tokens = text.split(/\s+/).filter(Boolean);
    return tokens.map((word, i) => {
      const globalIdx = startWordOffset + i;
      const isActive = globalIdx === activeWordIndex;
      return (
        <React.Fragment key={globalIdx}>
          <span
            style={
              isActive
                ? {
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-text)",
                    padding: "1px 5px",
                    borderRadius: "4px",
                    transition: "background-color 0.1s ease",
                  }
                : undefined
            }
          >
            {word}
          </span>{" "}
        </React.Fragment>
      );
    });
  };

  const handleDownloadOffline = async (chapter: Chapter) => {
    try {
      const cache = await caches.open("hakawati-audio-cache");
      await cache.add(resolveAudioUrl(chapter.audioUrl));
      setSavedOffline((prev) => ({ ...prev, [chapter.id]: true }));
    } catch {
      // Fallback: browser will cache on playback
    }
  };

  const relatedBookId = book.translatedToId || book.translatedFromId;

  return (
    <div className="container" style={{ paddingTop: "28px", paddingBottom: "140px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "28px",
        }}
      >
        <button
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "14px",
            color: "var(--text-muted)",
          }}
        >
          <ArrowRight size={16} />
          <span>العودة للمكتبة</span>
        </button>

        {relatedBookId && (
          <button
            onClick={() => onSwitchBook(relatedBookId)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              fontSize: "13px",
            }}
          >
            <Languages size={15} />
            <span>
              {book.language === "en" ? "قراءة وسماع النسخة العربية" : "Read & Listen in English"}
            </span>
          </button>
        )}
      </div>

      {/* Book Header */}
      <header
        style={{
          paddingBottom: "24px",
          borderBottom: "1px solid var(--border)",
          marginBottom: "28px",
          direction: book.language === "en" ? "ltr" : "rtl",
          textAlign: book.language === "en" ? "left" : "right",
        }}
      >
        <h1
          className={
            book.category === "poetry"
              ? "font-poetry"
              : book.language === "en"
                ? "font-en-serif"
                : ""
          }
          style={{ fontSize: "30px", fontWeight: 700, marginBottom: "6px" }}
        >
          {book.title}
        </h1>
        <div style={{ color: "var(--text-muted)", fontSize: "15px", marginBottom: "12px" }}>
          {book.author} · الراوي: {book.voiceName}
        </div>
        <p style={{ fontSize: "15px", color: "var(--text-muted)", maxWidth: "680px" }}>
          {book.description}
        </p>
      </header>

      {/* Journey / Progress Bar */}
      <section
        style={{
          backgroundColor: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          padding: "16px 20px",
          marginBottom: "28px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 600 }}>
              رحلتي في الكتاب ({progressInfo.completedCount} من {book.chapters.length} مكتمل · {progressInfo.percent}%)
            </div>
            {progressInfo.lastChapter && (
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                توقفت عند: {progressInfo.lastChapter.title}
                {progressInfo.lastPosSec > 0 ? ` (${formatPos(progressInfo.lastPosSec)})` : ""}
              </div>
            )}
          </div>

          {progressInfo.lastChapter && (
            <button
              onClick={() => {
                if (progressInfo.lastChapter) {
                  setSelectedChapter(progressInfo.lastChapter);
                  onPlayChapter(progressInfo.lastChapter);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "8px",
                backgroundColor: "var(--accent)",
                color: "var(--accent-text)",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              <Play size={14} />
              <span>أكمل من أين توقفت</span>
            </button>
          )}
        </div>

        <div
          style={{
            width: "100%",
            height: "6px",
            backgroundColor: "var(--border)",
            borderRadius: "3px",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progressInfo.percent}%`,
              height: "100%",
              backgroundColor: "var(--accent)",
              transition: "width 0.3s ease",
            }}
          />
        </div>
      </section>

      {/* Chapters List */}
      <section style={{ marginBottom: "36px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: 600, marginBottom: "12px" }}>
          الفصول والقصائد ({book.chapters.length})
        </h2>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            maxHeight: "340px",
            overflowY: "auto",
            paddingLeft: "4px",
          }}
        >
          {book.chapters.map((ch, idx) => {
            const isPlayingThis = activeChapter?.id === ch.id;
            const isSelected = selectedChapter.id === ch.id;
            return (
              <div
                key={ch.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                  backgroundColor: isSelected ? "var(--surface-hover)" : "var(--surface)",
                  border: `1px solid ${isPlayingThis ? "var(--accent)" : "var(--border)"}`,
                  borderRadius: "8px",
                  gap: "12px",
                }}
              >
                <button
                  onClick={() => {
                    setSelectedChapter(ch);
                    onPlayChapter(ch);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    flex: 1,
                    textAlign: "right",
                  }}
                >
                  <span
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "50%",
                      backgroundColor: isPlayingThis ? "var(--accent)" : "transparent",
                      color: isPlayingThis ? "var(--accent-text)" : "var(--text)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Play size={13} />
                  </span>
                  <span style={{ fontWeight: isSelected ? 600 : 400, fontSize: "15px" }}>
                    {idx + 1}. {ch.title}
                  </span>
                </button>

                <button
                  onClick={() => handleDownloadOffline(ch)}
                  title="حفظ للاستماع بدون إنترنت"
                  style={{
                    padding: "6px",
                    color: savedOffline[ch.id] ? "var(--text)" : "var(--text-muted)",
                  }}
                >
                  {savedOffline[ch.id] ? <Check size={16} /> : <Download size={16} />}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reader Section */}
      <section
        style={{
          backgroundColor: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "10px",
          padding: "28px 24px",
          direction: book.language === "en" ? "ltr" : "rtl",
          textAlign: book.language === "en" ? "left" : "right",
        }}
      >
        <h3
          className={book.category === "poetry" ? "font-poetry" : ""}
          style={{
            fontSize: "20px",
            fontWeight: 600,
            marginBottom: "20px",
            paddingBottom: "12px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          {selectedChapter.title}
        </h3>

        {selectedChapter.verses ? (
          <div
            className="font-poetry"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              fontSize: "22px",
              lineHeight: 2,
            }}
          >
            {(() => {
              let offset = 0;
              return selectedChapter.verses.map((v, i) => {
                const sadrOffset = offset;
                const sadrCount = v.sadr.split(/\s+/).filter(Boolean).length;
                offset += sadrCount;
                const ajuzOffset = offset;
                const ajuzCount = v.ajuz.split(/\s+/).filter(Boolean).length;
                offset += ajuzCount;
                return (
                  <div
                    key={i}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                      gap: "12px 32px",
                      textAlign: "center",
                      padding: "6px 0",
                    }}
                  >
                    <span>{renderHighlightedText(v.sadr, sadrOffset)}</span>
                    <span>{renderHighlightedText(v.ajuz, ajuzOffset)}</span>
                  </div>
                );
              });
            })()}
          </div>
        ) : (
          <div
            className={book.language === "en" ? "font-en-serif" : ""}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              fontSize: "18px",
              lineHeight: 1.9,
            }}
          >
            {(() => {
              let offset = 0;
              return selectedChapter.paragraphs?.map((p, i) => {
                const pOffset = offset;
                offset += p.split(/\s+/).filter(Boolean).length;
                return <p key={i}>{renderHighlightedText(p, pOffset)}</p>;
              });
            })()}
          </div>
        )}
      </section>
    </div>
  );
};

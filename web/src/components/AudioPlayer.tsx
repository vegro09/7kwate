import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, RotateCw, Moon, Volume2 } from "./Icons";
import { Book, Chapter } from "../types";
import { resolveAudioUrl } from "../utils/audio";

interface AudioPlayerProps {
  book: Book | null;
  chapter: Chapter | null;
  onChapterEnd?: () => void;
  onProgress?: (currentTime: number, duration: number, speechCharIndex?: number) => void;
}

const SPEEDS = [0.85, 1, 1.25, 1.5, 2];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getChapterText(chapter: Chapter): string {
  if (chapter.verses && chapter.verses.length > 0) {
    return chapter.verses.map((v) => `${v.sadr}، ${v.ajuz}.`).join("\n");
  }
  if (chapter.paragraphs && chapter.paragraphs.length > 0) {
    return chapter.paragraphs.join("\n");
  }
  return "";
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  book,
  chapter,
  onChapterEnd,
  onProgress,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  const hasMp3 = Boolean(chapter?.audioUrl);
  const storageKey = book && chapter ? `hakawati_pos_${book.id}_${chapter.id}` : null;
  const doneKey = book && chapter ? `hakawati_done_${book.id}_${chapter.id}` : null;
  const lastBookKey = book ? `hakawati_last_${book.id}` : null;

  const stopSpeech = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    stopSpeech();
    const audio = audioRef.current;
    if (!chapter || !book) return;

    if (chapter.audioUrl && audio) {
      audio.src = resolveAudioUrl(chapter.audioUrl);
      audio.playbackRate = SPEEDS[speedIndex];

      const saved = storageKey ? localStorage.getItem(storageKey) : null;
      const parsed = saved ? parseFloat(saved) : 0;
      audio.currentTime = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;

      if (lastBookKey) {
        localStorage.setItem(
          lastBookKey,
          JSON.stringify({ chapterId: chapter.id, chapterTitle: chapter.title })
        );
      }

      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else if ("speechSynthesis" in window) {
      // Instant fallback speech when chapter MP3 is not generated yet
      const text = getChapterText(chapter);
      if (text) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = book.language === "ar" ? "ar-SA" : "en-US";
        utter.rate = SPEEDS[speedIndex];
        utter.onboundary = (ev) => {
          if (ev.name === "word" || typeof ev.charIndex === "number") {
            onProgress?.(0, 0, ev.charIndex);
          }
        };
        utter.onend = () => {
          setIsPlaying(false);
          onChapterEnd?.();
        };
        window.speechSynthesis.speak(utter);
        setIsPlaying(true);
      }
    }

    return () => {
      stopSpeech();
    };
  }, [chapter?.id, chapter?.audioUrl]);

  useEffect(() => {
    if (!isPlaying || !hasMp3) return;
    let rafId: number;
    const tick = () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        setCurrentTime(audio.currentTime);
        onProgress?.(audio.currentTime, audio.duration || 0);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, hasMp3]);

  useEffect(() => {
    if (!book || !chapter || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: chapter.title,
      artist: book.author,
      album: book.title,
    });
  }, [book, chapter]);

  useEffect(() => {
    if (sleepMinutes === null) return;
    const timer = window.setTimeout(() => {
      audioRef.current?.pause();
      stopSpeech();
      setIsPlaying(false);
      setSleepMinutes(null);
    }, sleepMinutes * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutes]);

  if (!book || !chapter) return null;

  const togglePlay = () => {
    if (hasMp3) {
      const audio = audioRef.current;
      if (!audio) return;
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        audio.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    } else if ("speechSynthesis" in window) {
      if (isPlaying) {
        window.speechSynthesis.pause();
        setIsPlaying(false);
      } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsPlaying(true);
      } else {
        const utter = new SpeechSynthesisUtterance(getChapterText(chapter));
        utter.lang = book.language === "ar" ? "ar-SA" : "en-US";
        utter.rate = SPEEDS[speedIndex];
        window.speechSynthesis.speak(utter);
        setIsPlaying(true);
      }
    }
  };

  const seekBy = (delta: number) => {
    if (!hasMp3) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + delta));
  };

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[next];
    }
    if (!hasMp3 && "speechSynthesis" in window && isPlaying && chapter && book) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(getChapterText(chapter));
      utter.lang = book.language === "ar" ? "ar-SA" : "en-US";
      utter.rate = SPEEDS[next];
      utter.onboundary = (ev) => {
        if (ev.name === "word" || typeof ev.charIndex === "number") {
          onProgress?.(0, 0, ev.charIndex);
        }
      };
      window.speechSynthesis.speak(utter);
    }
  };

  const cycleSleep = () => {
    const options = [null, 15, 30, 60];
    const idx = options.indexOf(sleepMinutes);
    setSleepMinutes(options[(idx + 1) % options.length]);
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: "var(--surface)",
        borderTop: "1px solid var(--border)",
        padding: "12px 20px",
        zIndex: 50,
      }}
    >
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          const audio = audioRef.current;
          if (!audio) return;
          setCurrentTime(audio.currentTime);
          onProgress?.(audio.currentTime, audio.duration || 0);
          if (storageKey) {
            localStorage.setItem(storageKey, String(Math.floor(audio.currentTime)));
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (storageKey) {
            localStorage.setItem(storageKey, "0");
          }
          if (doneKey) {
            localStorage.setItem(doneKey, "1");
          }
          onChapterEnd?.();
        }}
      />

      <div
        className="container"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {hasMp3 && (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px", color: "var(--text-muted)" }}>
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (audioRef.current) audioRef.current.currentTime = val;
                setCurrentTime(val);
              }}
              style={{
                flex: 1,
                accentColor: "var(--accent)",
                height: "3px",
                cursor: "pointer",
              }}
            />
            <span>{formatTime(duration)}</span>
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: "14px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {book.title}
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "var(--text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span>{chapter.title}</span>
              <span>·</span>
              <Volume2 size={12} />
              <span>{hasMp3 ? book.voiceName : `${book.voiceName} (قراءة فورية)`}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button onClick={() => seekBy(-15)} title="تأخير 15 ثانية" aria-label="Rewind 15s">
              <RotateCcw size={18} />
            </button>
            <button
              onClick={togglePlay}
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                backgroundColor: "var(--accent)",
                color: "var(--accent-text)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              aria-label={isPlaying ? "إيقاف مؤقت" : "تشغيل"}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button onClick={() => seekBy(15)} title="تقديم 15 ثانية" aria-label="Forward 15s">
              <RotateCw size={18} />
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "13px" }}>
            <button
              onClick={cycleSpeed}
              style={{
                padding: "4px 8px",
                border: "1px solid var(--border)",
                borderRadius: "6px",
                fontWeight: 500,
              }}
            >
              {SPEEDS[speedIndex]}x
            </button>
            <button
              onClick={cycleSleep}
              title="مؤقت النوم"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                color: sleepMinutes ? "var(--text)" : "var(--text-muted)",
              }}
            >
              <Moon size={16} />
              {sleepMinutes && <span>{sleepMinutes}د</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export type BookLanguage = "ar" | "en";
export type BookCategory = "poetry" | "novel" | "heritage" | "classic" | "translated";

export interface PoetryVerse {
  sadr: string;
  ajuz: string;
}

export interface Chapter {
  id: string;
  title: string;
  audioUrl: string;
  durationSec?: number;
  paragraphs?: string[];
  verses?: PoetryVerse[];
}

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  language: BookLanguage;
  category: BookCategory;
  description: string;
  voiceId?: string;
  voiceName: string;
  chapterCount?: number;
  totalDurationSec?: number;
  coverUrl?: string;
  translatedFromId?: string;
  translatedToId?: string;
}

export interface Book extends BookSummary {
  chapters: Chapter[];
}

import { create } from "zustand";

export type Lang = "en" | "sv";

export const LANG_STORAGE_KEY = "ff-lang";

export function readStoredLang(): Lang {
  if (typeof window === "undefined") return "sv";
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === "en" || stored === "sv") return stored;
    return "sv";
  } catch {
    return "sv";
  }
}

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLang = create<LangState>((set) => ({
  lang: "sv",
  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      /* ignore quota / private mode */
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
    set({ lang });
  },
}));

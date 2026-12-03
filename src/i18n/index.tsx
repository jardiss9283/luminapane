// LuminaPane (c) 2026 Thor, MIT
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ipc } from "../lib/ipc";
import { translations, type Lang, type TKey } from "./translations";

function detectLang(): Lang {
  const name = navigator.language.toLowerCase();
  return name.startsWith("nb") || name.startsWith("no") || name.startsWith("nn") ? "nb" : "en";
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey, vars?: Record<string, string>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(detectLang);

  // A saved choice beats the system language.
  useEffect(() => {
    ipc
      .getSettings()
      .then((s) => {
        if (s.language === "en" || s.language === "nb") setLang(s.language);
      })
      .catch(() => undefined);
  }, []);

  const t = useCallback(
    (key: TKey, vars?: Record<string, string>) => {
      let text = translations[lang][key];
      if (vars) {
        for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(value);
      }
      return text;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

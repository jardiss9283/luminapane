// LuminaPane (c) 2026 Thor, MIT
import { useCallback, useEffect, useRef, useState } from "react";
import { applyTheme } from "../engine/ThemeEngine";
import { useI18n } from "../i18n";
import type { Lang } from "../i18n/translations";
import type { Settings } from "../types/luminapane";
import { ipc } from "./ipc";

/**
 * Language, glass tint and glass strength with live preview and saving.
 * Tint and language save at once; the slider saves 300 ms after it stops moving.
 * Call `flush` before leaving the screen.
 */
export function useAppearance(settings: Settings, onChange: (settings: Settings) => void) {
  const { setLang } = useI18n();
  const [tint, setTintState] = useState(settings.tint);
  const [opacity, setOpacityState] = useState(settings.glassOpacity);

  const latest = useRef({ language: settings.language, tint: settings.tint, glassOpacity: settings.glassOpacity });
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const v = latest.current;
    ipc.setAppearance(v.language, v.tint, v.glassOpacity).then(onChange).catch(console.error);
  }, [onChange]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setLanguage = useCallback(
    (code: Lang) => {
      setLang(code);
      latest.current.language = code;
      dirty.current = true;
      flush();
    },
    [setLang, flush],
  );

  const setTint = useCallback(
    (id: string) => {
      setTintState(id);
      latest.current.tint = id;
      applyTheme({ tint: id, glassOpacity: latest.current.glassOpacity });
      dirty.current = true;
      flush();
    },
    [flush],
  );

  const setOpacity = useCallback(
    (value: number) => {
      setOpacityState(value);
      latest.current.glassOpacity = value;
      applyTheme({ tint: latest.current.tint, glassOpacity: value });
      dirty.current = true;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, 300);
    },
    [flush],
  );

  return { tint, opacity, setLanguage, setTint, setOpacity, flush };
}

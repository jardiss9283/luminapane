// LuminaPane (c) 2026 Thor, MIT
import { useCallback, useEffect, useRef, useState } from "react";
import { ACCENT_PRESETS, applyTheme } from "../engine/ThemeEngine";
import { useI18n } from "../i18n";
import { LANGUAGES, type Lang } from "../i18n/translations";
import { ipc } from "../lib/ipc";
import type { Settings } from "../types/luminapane";
import { GlassPanel } from "./LiquidGlassCanvas";

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onBack: () => void;
}

export default function SettingsModal({ settings, onChange, onBack }: Props) {
  const { t, lang, setLang } = useI18n();
  const [accent, setAccent] = useState(settings.accent);
  const [opacity, setOpacity] = useState(settings.glassOpacity);

  const latest = useRef({ language: settings.language, accent: settings.accent, glassOpacity: settings.glassOpacity });
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const persist = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    const v = latest.current;
    ipc.setAppearance(v.language, v.accent, v.glassOpacity).then(onChange).catch(console.error);
  }, [onChange]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function chooseLanguage(code: Lang) {
    setLang(code);
    latest.current.language = code;
    dirty.current = true;
    persist();
  }

  function chooseAccent(color: string) {
    setAccent(color);
    latest.current.accent = color;
    applyTheme({ accent: color, glassOpacity: opacity });
    dirty.current = true;
    persist();
  }

  function changeOpacity(value: number) {
    setOpacity(value);
    latest.current.glassOpacity = value;
    applyTheme({ accent, glassOpacity: value });
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(persist, 300);
  }

  function back() {
    persist();
    onBack();
  }

  return (
    <GlassPanel radius={22} className="menu">
      <header className="menu-head">
        <button className="menu-back" onClick={back}>
          ‹ {t("settings.back")}
        </button>
        <strong>{t("settings.title")}</strong>
      </header>

      <div className="settings-body">
        <section>
          <h2>{t("settings.language")}</h2>
          <div className="seg">
            {LANGUAGES.map((l) => (
              <button key={l.code} aria-pressed={lang === l.code} onClick={() => chooseLanguage(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>{t("settings.accent")}</h2>
          <div className="swatches">
            {ACCENT_PRESETS.map((color) => (
              <button
                key={color}
                className="swatch"
                style={{ background: color }}
                aria-label={color}
                aria-pressed={accent === color}
                onClick={() => chooseAccent(color)}
              />
            ))}
          </div>
        </section>

        <section>
          <h2>{t("settings.glass")}</h2>
          <input
            type="range"
            min={0.1}
            max={0.8}
            step={0.02}
            value={opacity}
            onChange={(e) => changeOpacity(Number(e.target.value))}
            aria-label={t("settings.glass")}
          />
        </section>
      </div>
    </GlassPanel>
  );
}

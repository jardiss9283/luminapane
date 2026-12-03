// LuminaPane (c) 2026 Thor, MIT
import { useCallback, useState } from "react";
import { useI18n } from "../i18n";
import { ipc } from "../lib/ipc";
import type { Settings } from "../types/luminapane";
import { WIDGETS } from "../widgets/WidgetRegistry";
import { GlassPanel } from "./LiquidGlassCanvas";

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onBack: () => void;
}

export default function WidgetPickerModal({ settings, onChange, onBack }: Props) {
  const { t } = useI18n();
  const [city, setCity] = useState(settings.weatherCity);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(
    (ids: string[], cityName: string) => {
      setError(null);
      ipc
        .setWidgets(ids, cityName)
        .then(onChange)
        .catch((e) => setError(String(e)));
    },
    [onChange],
  );

  function toggle(id: string) {
    const wasOn = settings.widgets.includes(id);
    const next = WIDGETS.map((w) => w.id).filter((wid) => (wid === id ? !wasOn : settings.widgets.includes(wid)));
    save(next, city);
  }

  function commitCity() {
    if (city.trim() !== settings.weatherCity) save(settings.widgets, city);
  }

  function back() {
    commitCity();
    onBack();
  }

  return (
    <GlassPanel radius={22} className="menu">
      <header className="menu-head">
        <button className="menu-back" onClick={back}>
          ‹ {t("settings.back")}
        </button>
        <strong>{t("widgets.title")}</strong>
      </header>
      <p className="picker-hint">{t("widgets.hint")}</p>

      <ul className="picker-list">
        {WIDGETS.map((w) => {
          const on = settings.widgets.includes(w.id);
          return (
            <li key={w.id}>
              <button role="switch" aria-checked={on} className="picker-row" onClick={() => toggle(w.id)}>
                <span className="picker-text">
                  <strong>{t(w.nameKey)}</strong>
                  <span>{t(w.descKey)}</span>
                </span>
                <span className="switch" aria-hidden="true" />
              </button>
              {w.id === "weather" && on && (
                <div className="picker-config">
                  <label className="field">
                    <span>{t("widget.weather.city")}</span>
                    <input
                      value={city}
                      maxLength={80}
                      onChange={(e) => setCity(e.target.value)}
                      onBlur={commitCity}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                  </label>
                  <p>{t("widget.weather.privacy")}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p className="login-error picker-error" role="alert">
          {error}
        </p>
      )}
    </GlassPanel>
  );
}

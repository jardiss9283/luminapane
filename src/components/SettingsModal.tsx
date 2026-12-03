// LuminaPane (c) 2026 Thor, MIT
import { useI18n } from "../i18n";
import { LANGUAGES } from "../i18n/translations";
import { useAppearance } from "../lib/useAppearance";
import type { Settings } from "../types/luminapane";
import { GlassPanel } from "./LiquidGlassCanvas";
import TintChoices from "./TintChoices";

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onBack: () => void;
}

export default function SettingsModal({ settings, onChange, onBack }: Props) {
  const { t, lang } = useI18n();
  const appearance = useAppearance(settings, onChange);

  function back() {
    appearance.flush();
    onBack();
  }

  return (
    <GlassPanel radius={22} minOpacity={0.7} className="menu">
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
              <button key={l.code} aria-pressed={lang === l.code} onClick={() => appearance.setLanguage(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>{t("settings.tint")}</h2>
          <TintChoices tint={appearance.tint} onPick={appearance.setTint} />
        </section>

        <section>
          <h2>{t("settings.glass")}</h2>
          <input
            type="range"
            min={0.1}
            max={0.8}
            step={0.02}
            value={appearance.opacity}
            onChange={(e) => appearance.setOpacity(Number(e.target.value))}
            aria-label={t("settings.glass")}
          />
        </section>
      </div>
    </GlassPanel>
  );
}

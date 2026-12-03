// LuminaPane (c) 2026 Thor, MIT
import { useState } from "react";
import { useI18n } from "../i18n";
import { LANGUAGES } from "../i18n/translations";
import { useAppearance } from "../lib/useAppearance";
import type { Settings } from "../types/luminapane";
import TintChoices from "./TintChoices";
import WidgetChoices from "./WidgetChoices";

export const WIZARD_STEPS = 3;

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  step: number;
  onStep: (step: number) => void;
  onFinish: () => Promise<void>;
}

/** First launch: language, glass style, widgets. Every choice is saved and previewed as you make it. */
export default function SetupWizard({ settings, onChange, step, onStep, onFinish }: Props) {
  const { t, lang } = useI18n();
  const appearance = useAppearance(settings, onChange);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      appearance.flush();
      await onFinish();
    } catch (e) {
      setError(String(e));
      setBusy(false);
    }
  }

  return (
    <div className="wiz">
      {step === 1 && (
        <>
          <h1>{t("wizard.langTitle")}</h1>
          <p className="wiz-sub">{t("wizard.langPick")}</p>
          <div className="lang-grid">
            {LANGUAGES.map((l) => (
              <button key={l.code} aria-pressed={lang === l.code} onClick={() => appearance.setLanguage(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="wiz-hint">{t("wizard.langHint")}</p>
        </>
      )}

      {step === 2 && (
        <>
          <h1>{t("wizard.styleTitle")}</h1>
          <p className="wiz-sub">{t("wizard.stylePick")}</p>
          <TintChoices tint={appearance.tint} onPick={appearance.setTint} />
          <div className="wiz-slider">
            <span>{t("settings.glass")}</span>
            <input
              type="range"
              min={0.1}
              max={0.8}
              step={0.02}
              value={appearance.opacity}
              onChange={(e) => appearance.setOpacity(Number(e.target.value))}
              aria-label={t("settings.glass")}
            />
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1>{t("wizard.widgetsTitle")}</h1>
          <p className="wiz-sub">{t("wizard.widgetsPick")}</p>
          <WidgetChoices settings={settings} onChange={onChange} />
        </>
      )}

      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      <div className="wiz-foot">
        {step > 1 ? (
          <button className="btn btn-quiet" onClick={() => onStep(step - 1)} disabled={busy}>
            {t("settings.back")}
          </button>
        ) : (
          <span />
        )}
        {step < WIZARD_STEPS ? (
          <button className="btn btn-primary" onClick={() => onStep(step + 1)}>
            {t("wizard.next")}
          </button>
        ) : (
          <button className="btn btn-primary" onClick={finish} disabled={busy}>
            {t("wizard.finish")}
          </button>
        )}
      </div>
    </div>
  );
}

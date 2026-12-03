// LuminaPane (c) 2026 Thor, MIT
import { TINTS } from "../engine/ThemeEngine";
import { useI18n } from "../i18n";

interface Props {
  tint: string;
  onPick: (id: string) => void;
}

/** The six glass tint presets as round swatches with names. */
export default function TintChoices({ tint, onPick }: Props) {
  const { t } = useI18n();
  return (
    <div className="tints" role="radiogroup" aria-label={t("settings.tint")}>
      {TINTS.map((preset) => (
        <button
          key={preset.id}
          role="radio"
          aria-checked={tint === preset.id}
          className="tint"
          onClick={() => onPick(preset.id)}
        >
          <span className="tint-dot" style={{ background: preset.swatch }} />
          {t(preset.labelKey)}
        </button>
      ))}
    </div>
  );
}

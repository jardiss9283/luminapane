// LuminaPane (c) 2026 Thor, MIT
import { useI18n } from "../i18n";
import type { Settings } from "../types/luminapane";
import { GlassPanel } from "./LiquidGlassCanvas";
import WidgetChoices from "./WidgetChoices";

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onBack: () => void;
}

export default function WidgetPickerModal({ settings, onChange, onBack }: Props) {
  const { t } = useI18n();
  return (
    <GlassPanel radius={22} minOpacity={0.7} className="menu">
      <header className="menu-head">
        <button className="menu-back" onClick={onBack}>
          ‹ {t("settings.back")}
        </button>
        <strong>{t("widgets.title")}</strong>
      </header>
      <p className="picker-hint">{t("widgets.hint")}</p>
      <WidgetChoices settings={settings} onChange={onChange} />
    </GlassPanel>
  );
}

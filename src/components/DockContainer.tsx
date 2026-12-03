// LuminaPane (c) 2026 Thor, MIT
import { useI18n } from "../i18n";
import type { Settings } from "../types/luminapane";
import { enabledWidgets } from "../widgets/WidgetRegistry";
import { GlassPanel } from "./LiquidGlassCanvas";
import ToastOverlay from "./ToastOverlay";
import { LogoMark } from "./ui";

interface Props {
  settings: Settings | null;
  menuOpen: boolean;
  onToggleMenu: () => void;
}

export default function DockContainer({ settings, menuOpen, onToggleMenu }: Props) {
  const { t } = useI18n();
  const widgets = settings ? enabledWidgets(settings) : [];
  return (
    <GlassPanel radius={22} className="dock-capsule">
      <button className="dock-logo" aria-label={t("dock.menu")} aria-expanded={menuOpen} onClick={onToggleMenu}>
        <LogoMark size={34} />
      </button>
      {settings &&
        widgets.map(({ id, Component }) => (
          <div key={id} className={`dock-slot dock-slot-${id}`}>
            <Component settings={settings} />
          </div>
        ))}
      <ToastOverlay />
    </GlassPanel>
  );
}

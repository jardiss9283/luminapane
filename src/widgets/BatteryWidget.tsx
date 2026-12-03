// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { useI18n } from "../i18n";

interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
}
type NavigatorWithBattery = Navigator & { getBattery?: () => Promise<BatteryManager> };

/** Shows nothing on a device whose WebView has no battery information. */
export default function BatteryWidget() {
  const { t } = useI18n();
  const [info, setInfo] = useState<{ level: number; charging: boolean } | null>(null);

  useEffect(() => {
    const nav = navigator as NavigatorWithBattery;
    if (!nav.getBattery) return;
    let battery: BatteryManager | undefined;
    let cancelled = false;
    const sync = () => {
      if (battery) setInfo({ level: battery.level, charging: battery.charging });
    };
    nav
      .getBattery()
      .then((b) => {
        if (cancelled) return;
        battery = b;
        sync();
        b.addEventListener("levelchange", sync);
        b.addEventListener("chargingchange", sync);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      battery?.removeEventListener("levelchange", sync);
      battery?.removeEventListener("chargingchange", sync);
    };
  }, []);

  if (!info) return null;
  return (
    <div className="dock-battery" title={info.charging ? t("battery.charging") : undefined}>
      <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true">
        <rect x="0.75" y="0.75" width="19.5" height="10.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".7" />
        <rect x="2.5" y="2.5" width={Math.max(1, 16 * info.level)} height="7" rx="1.5" fill={info.charging ? "var(--accent)" : "currentColor"} />
        <rect x="21.5" y="4" width="2" height="4" rx="1" fill="currentColor" opacity=".7" />
      </svg>
      <span>{Math.round(info.level * 100)}%</span>
    </div>
  );
}

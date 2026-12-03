// LuminaPane (c) 2026 Thor, MIT
import type { ComponentType } from "react";
import type { TKey } from "../i18n/translations";
import type { Settings } from "../types/luminapane";
import AppsWidget from "./AppsWidget";
import BatteryWidget from "./BatteryWidget";
import ClockWidget from "./ClockWidget";
import SystemWidget from "./SystemWidget";
import TimerWidget from "./TimerWidget";
import type { WidgetProps } from "./types";
import WeatherWidget from "./WeatherWidget";

export interface WidgetDef {
  id: string;
  nameKey: TKey;
  descKey: TKey;
  Component: ComponentType<WidgetProps>;
}

/** Every widget a user can switch on, in dock order. Ids must match the Rust allow-list. */
export const WIDGETS: WidgetDef[] = [
  { id: "apps", nameKey: "widget.apps.name", descKey: "widget.apps.desc", Component: AppsWidget },
  { id: "clock", nameKey: "widget.clock.name", descKey: "widget.clock.desc", Component: ClockWidget },
  { id: "weather", nameKey: "widget.weather.name", descKey: "widget.weather.desc", Component: WeatherWidget },
  { id: "timer", nameKey: "widget.timer.name", descKey: "widget.timer.desc", Component: TimerWidget },
  { id: "battery", nameKey: "widget.battery.name", descKey: "widget.battery.desc", Component: BatteryWidget },
  { id: "system", nameKey: "widget.system.name", descKey: "widget.system.desc", Component: SystemWidget },
];

export function enabledWidgets(settings: Settings): WidgetDef[] {
  return WIDGETS.filter((w) => settings.widgets.includes(w.id));
}

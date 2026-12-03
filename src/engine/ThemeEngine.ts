// LuminaPane (c) 2026 Thor, MIT
import type { Settings, Theme } from "../types/luminapane";
import { bus } from "./EventBus";

export const DEFAULT_THEME: Theme = { accent: "#8fa6ff", glassOpacity: 0.34 };

/** Light enough to keep text on the primary button readable. */
export const ACCENT_PRESETS = ["#8fa6ff", "#7fd6c2", "#ffb48f", "#d9a0ff", "#ffd36e", "#9fe08a"] as const;

let current: Theme = DEFAULT_THEME;

export function getTheme(): Theme {
  return current;
}

export function hexToRgb01(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return hexToRgb01(DEFAULT_THEME.accent);
  const n = parseInt(match[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Turns saved settings into a safe theme, falling back to the defaults. */
export function themeFromSettings(settings: Pick<Settings, "accent" | "glassOpacity">): Theme {
  const accent = /^#[0-9a-f]{6}$/i.test(settings.accent) ? settings.accent : DEFAULT_THEME.accent;
  const opacity = Number.isFinite(settings.glassOpacity) ? settings.glassOpacity : DEFAULT_THEME.glassOpacity;
  return { accent, glassOpacity: Math.min(0.8, Math.max(0.1, opacity)) };
}

export function applyTheme(theme: Theme): void {
  current = { ...theme };
  const root = document.documentElement.style;
  root.setProperty("--accent", theme.accent);
  root.setProperty("--glass-opacity", String(theme.glassOpacity));
  bus.emit("theme:changed", current);
}

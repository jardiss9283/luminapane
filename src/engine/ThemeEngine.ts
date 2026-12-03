// LuminaPane (c) 2026 Thor, MIT
import type { TKey } from "../i18n/translations";
import type { Settings, Theme } from "../types/luminapane";
import { bus } from "./EventBus";

export interface TintPreset {
  id: string;
  labelKey: TKey;
  /** Color of the round swatch in the pickers. */
  swatch: string;
  /** Used for buttons, switches and highlights. */
  accent: string;
  /** Base color of the glass shader, 0 to 1 per channel. */
  base: [number, number, number];
}

/** Ids must match the Rust allow-list in commands.rs. */
export const TINTS: TintPreset[] = [
  { id: "crystal", labelKey: "tint.crystal", swatch: "#aab4c6", accent: "#b8c4d8", base: [0.16, 0.18, 0.22] },
  { id: "azure", labelKey: "tint.azure", swatch: "#3d8bff", accent: "#6fa4ff", base: [0.06, 0.14, 0.32] },
  { id: "violet", labelKey: "tint.violet", swatch: "#9a5cff", accent: "#b48cff", base: [0.16, 0.08, 0.3] },
  { id: "mint", labelKey: "tint.mint", swatch: "#2fd08a", accent: "#6fe0b0", base: [0.05, 0.22, 0.16] },
  { id: "smoked", labelKey: "tint.smoked", swatch: "#3a3d45", accent: "#9aa4b5", base: [0.05, 0.06, 0.08] },
  { id: "rose", labelKey: "tint.rose", swatch: "#ff5c9c", accent: "#ff8fbb", base: [0.3, 0.08, 0.18] },
];

export const DEFAULT_THEME: Theme = { tint: "azure", glassOpacity: 0.34 };

let current: Theme = DEFAULT_THEME;

export function getTheme(): Theme {
  return current;
}

export function tintById(id: string): TintPreset {
  return TINTS.find((t) => t.id === id) ?? TINTS[1];
}

export function hexToRgb01(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return [0.44, 0.64, 1];
  const n = parseInt(match[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Turns saved settings into a safe theme, falling back to the defaults. */
export function themeFromSettings(settings: Pick<Settings, "tint" | "glassOpacity">): Theme {
  const opacity = Number.isFinite(settings.glassOpacity) ? settings.glassOpacity : DEFAULT_THEME.glassOpacity;
  return { tint: tintById(settings.tint).id, glassOpacity: Math.min(0.8, Math.max(0.1, opacity)) };
}

export function applyTheme(theme: Theme): void {
  current = { ...theme };
  const root = document.documentElement.style;
  root.setProperty("--accent", tintById(theme.tint).accent);
  root.setProperty("--glass-opacity", String(theme.glassOpacity));
  bus.emit("theme:changed", current);
}

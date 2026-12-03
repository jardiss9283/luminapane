// LuminaPane (c) 2026 Thor, MIT
import type { Settings } from "../types/luminapane";

/** Every dock widget receives the current settings. */
export interface WidgetProps {
  settings: Settings;
}

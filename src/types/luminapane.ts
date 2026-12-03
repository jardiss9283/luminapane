// LuminaPane (c) 2026 Thor, MIT
export interface AuthProfile {
  email: string;
  name: string;
  picture?: string | null;
}

export interface AuthState {
  signedIn: boolean;
  skipped: boolean;
  needsLogin: boolean;
  profile: AuthProfile | null;
  googleConfigured: boolean;
}

export interface AppInfo {
  name: string;
  version: string;
  author: string;
  contact: string;
  license: string;
}

export interface Settings {
  hideTaskbar: boolean;
  /** "en", "nb", or "" to follow the system language. */
  language: string;
  /** Glass tint preset id, see ThemeEngine. */
  tint: string;
  /** False until the first-launch wizard has been finished. */
  setupDone: boolean;
  glassOpacity: number;
  /** Ids of the widgets shown in the dock. */
  widgets: string[];
  weatherCity: string;
}

export interface Theme {
  tint: string;
  glassOpacity: number;
}

export interface SystemStats {
  cpuPercent: number;
  memPercent: number;
  memUsedMb: number;
  memTotalMb: number;
}

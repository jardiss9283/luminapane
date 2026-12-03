// LuminaPane (c) 2026 Thor, MIT
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import type { AppInfo, AuthProfile, AuthState, Settings, SystemStats } from "../types/luminapane";

/** Typed wrappers around the Rust commands in src-tauri/src/commands.rs. */
export const ipc = {
  appInfo: () => invoke<AppInfo>("app_info"),
  authStatus: () => invoke<AuthState>("auth_status"),
  signInGoogle: () => invoke<AuthProfile>("auth_sign_in_google"),
  authSkip: () => invoke<void>("auth_skip"),
  signOut: () => invoke<void>("auth_sign_out"),
  finishLogin: () => invoke<void>("finish_login"),
  setDockExpanded: (expanded: boolean) => invoke<void>("set_dock_expanded", { expanded }),
  quit: () => invoke<void>("quit_app"),
  getSettings: () => invoke<Settings>("get_settings"),
  setHideTaskbar: (hidden: boolean) => invoke<Settings>("set_hide_taskbar", { hidden }),
  setAppearance: (language: string, tint: string, glassOpacity: number) =>
    invoke<Settings>("set_appearance", { language, tint, glassOpacity }),
  completeSetup: () => invoke<void>("complete_setup"),
  launchApp: (id: string) => invoke<void>("launch_app", { id }),
  saveGoogleConfig: (clientId: string, clientSecret: string) =>
    invoke<void>("auth_save_google_config", { clientId, clientSecret }),
  setWidgets: (widgets: string[], weatherCity: string) => invoke<Settings>("set_widgets", { widgets, weatherCity }),
  authCancel: () => invoke<void>("auth_cancel"),
  setDisplayName: (name: string) => invoke<AuthProfile>("auth_set_display_name", { name }),
  systemStats: () => invoke<SystemStats>("system_stats"),
};

/** "login" or "dock". Falls back to "dock" when opened in a plain browser. */
export function windowLabel(): string {
  try {
    return getCurrentWebviewWindow().label;
  } catch {
    return "dock";
  }
}

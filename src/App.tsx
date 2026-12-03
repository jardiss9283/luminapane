// LuminaPane (c) 2026 Thor, MIT
import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useState } from "react";
import DockContainer from "./components/DockContainer";
import LoginScreen from "./components/LoginScreen";
import SettingsModal from "./components/SettingsModal";
import WidgetPickerModal from "./components/WidgetPickerModal";
import SystemMenu from "./components/SystemMenu";
import { bus } from "./engine/EventBus";
import { applyTheme, themeFromSettings } from "./engine/ThemeEngine";
import { I18nProvider, useI18n } from "./i18n";
import { ipc, windowLabel } from "./lib/ipc";
import type { AppInfo, AuthState, Settings } from "./types/luminapane";

export default function App() {
  return (
    <I18nProvider>
      <Root />
    </I18nProvider>
  );
}

function Root() {
  useEffect(() => {
    ipc
      .getSettings()
      .then((s) => applyTheme(themeFromSettings(s)))
      .catch(() => undefined);
  }, []);
  return windowLabel() === "login" ? <LoginScreen /> : <Dock />;
}

type Panel = "menu" | "settings" | "widgets" | null;

function Dock() {
  const { t } = useI18n();
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    ipc.appInfo().then(setInfo).catch(console.error);
    ipc.getSettings().then(setSettings).catch(console.error);
  }, []);

  // Rust tells us when the Windows taskbar was restored (hotkey or tray).
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    listen("taskbar-restored", () => bus.emit("toast", { message: t("toast.taskbarRestored") })).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [t]);

  // The window grows upward to make room for a panel, then shrinks back.
  const openMenu = useCallback(async () => {
    const [a, s] = await Promise.all([ipc.authStatus(), ipc.getSettings()]);
    setAuth(a);
    setSettings(s);
    await ipc.setDockExpanded(true);
    setPanel("menu");
  }, []);

  const closePanel = useCallback(async () => {
    setPanel(null);
    await ipc.setDockExpanded(false);
  }, []);

  useEffect(() => {
    if (panel === null) return;
    const close = () => void closePanel();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", close);
    };
  }, [panel, closePanel]);

  return (
    <div
      className="dock-root"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && panel !== null) void closePanel();
      }}
    >
      {panel === "menu" && info && auth && settings && (
        <SystemMenu
          info={info}
          auth={auth}
          settings={settings}
          onClose={() => void closePanel()}
          onSettings={() => setPanel("settings")}
          onWidgets={() => setPanel("widgets")}
        />
      )}
      {panel === "widgets" && settings && (
        <WidgetPickerModal settings={settings} onChange={setSettings} onBack={() => setPanel("menu")} />
      )}
      {panel === "settings" && settings && (
        <SettingsModal settings={settings} onChange={setSettings} onBack={() => setPanel("menu")} />
      )}

      <DockContainer settings={settings} menuOpen={panel !== null} onToggleMenu={() => void (panel ? closePanel() : openMenu())} />
    </div>
  );
}

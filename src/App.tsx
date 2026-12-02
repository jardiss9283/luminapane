// LuminaPane (c) 2026 Jardar Røste Kise, MIT
import { useCallback, useEffect, useState } from "react";
import LoginScreen from "./components/LoginScreen";
import SystemMenu from "./components/SystemMenu";
import { LogoMark } from "./components/ui";
import { useClock } from "./lib/hooks";
import { ipc, windowLabel } from "./lib/ipc";
import type { AppInfo, AuthState } from "./types/luminapane";

export default function App() {
  return windowLabel() === "login" ? <LoginScreen /> : <Dock />;
}

function Dock() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const now = useClock();

  useEffect(() => {
    ipc.appInfo().then(setInfo).catch(console.error);
  }, []);

  // The window grows upward to make room for the menu, then shrinks back.
  const openMenu = useCallback(async () => {
    setAuth(await ipc.authStatus());
    await ipc.setDockExpanded(true);
    setMenuOpen(true);
  }, []);

  const closeMenu = useCallback(async () => {
    setMenuOpen(false);
    await ipc.setDockExpanded(false);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => void closeMenu();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", close);
    };
  }, [menuOpen, closeMenu]);

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });

  return (
    <div
      className="dock-root"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && menuOpen) void closeMenu();
      }}
    >
      {menuOpen && info && auth && <SystemMenu info={info} auth={auth} onClose={() => void closeMenu()} />}

      <div className="dock-capsule">
        <button
          className="dock-logo"
          aria-label="LuminaPane menu"
          aria-expanded={menuOpen}
          onClick={() => void (menuOpen ? closeMenu() : openMenu())}
        >
          <LogoMark size={34} />
        </button>
        <div className="dock-clock">
          <span className="dock-time">{time}</span>
          <span className="dock-date">{date}</span>
        </div>
      </div>
    </div>
  );
}

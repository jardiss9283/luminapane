// LuminaPane (c) 2026 Thor, MIT
import { openUrl } from "@tauri-apps/plugin-opener";
import { ipc } from "../lib/ipc";
import type { AppInfo, AuthState, Settings } from "../types/luminapane";
import { Avatar } from "./ui";

interface Props {
  info: AppInfo;
  auth: AuthState;
  settings: Settings;
  onClose: () => void;
}

export default function SystemMenu({ info, auth, settings, onClose }: Props) {
  const profile = auth.profile;

  async function signOutOrIn() {
    onClose();
    await ipc.signOut();
  }

  async function toggleTaskbar() {
    onClose();
    await ipc.setHideTaskbar(!settings.hideTaskbar);
  }

  return (
    <div className="menu" role="menu">
      <header className="menu-head">
        <Avatar profile={profile} />
        <div className="menu-id">
          <strong>{profile?.name ?? "Guest"}</strong>
          <span>{profile?.email ?? "Not signed in"}</span>
        </div>
      </header>

      <div className="menu-items">
        <button role="menuitem" onClick={toggleTaskbar}>
          {settings.hideTaskbar ? "Show the Windows taskbar" : "Hide the Windows taskbar"}
        </button>
        <span className="menu-hint">Ctrl+Alt+Shift+R brings the taskbar back at any time.</span>
        <button role="menuitem" onClick={signOutOrIn}>
          {auth.signedIn ? "Sign out" : "Sign in with Google"}
        </button>
        <button role="menuitem" onClick={() => void ipc.quit()}>
          Quit {info.name}
        </button>
      </div>

      <footer className="menu-foot">
        <span>
          {info.name} {info.version}
        </span>
        <span>
          © {info.author}, {info.license} license
        </span>
        <button className="menu-mail" onClick={() => void openUrl(`mailto:${info.contact}`)}>
          {info.contact}
        </button>
      </footer>
    </div>
  );
}

// LuminaPane (c) 2026 Thor, MIT
import { openUrl } from "@tauri-apps/plugin-opener";
import { useI18n } from "../i18n";
import { ipc } from "../lib/ipc";
import type { AppInfo, AuthState, Settings } from "../types/luminapane";
import { GlassPanel } from "./LiquidGlassCanvas";
import { Avatar } from "./ui";

interface Props {
  info: AppInfo;
  auth: AuthState;
  settings: Settings;
  onClose: () => void;
  onSettings: () => void;
  onWidgets: () => void;
}

export default function SystemMenu({ info, auth, settings, onClose, onSettings, onWidgets }: Props) {
  const { t } = useI18n();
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
    <GlassPanel radius={22} minOpacity={0.7} className="menu">
      <header className="menu-head">
        <Avatar profile={profile} />
        <div className="menu-id">
          <strong>{profile?.name ?? t("menu.guest")}</strong>
          <span>{profile?.email ?? t("menu.notSignedIn")}</span>
        </div>
      </header>

      <div className="menu-items" role="menu">
        <button role="menuitem" onClick={onWidgets}>
          {t("menu.widgets")}
        </button>
        <button role="menuitem" onClick={onSettings}>
          {t("menu.settings")}
        </button>
        <button role="menuitem" onClick={toggleTaskbar}>
          {settings.hideTaskbar ? t("menu.showTaskbar") : t("menu.hideTaskbar")}
        </button>
        <span className="menu-hint">{t("menu.taskbarHint")}</span>
        <button role="menuitem" onClick={signOutOrIn}>
          {auth.signedIn ? t("menu.signOut") : t("menu.signIn")}
        </button>
        <button role="menuitem" onClick={() => void ipc.quit()}>
          {t("menu.quit", { name: info.name })}
        </button>
      </div>

      <footer className="menu-foot">
        <span>
          {info.name} {info.version}
        </span>
        <span>{t("menu.license", { author: info.author, license: info.license })}</span>
        <button className="menu-mail" onClick={() => void openUrl(`mailto:${info.contact}`)}>
          {info.contact}
        </button>
      </footer>
    </GlassPanel>
  );
}

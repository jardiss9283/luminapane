// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { ipc } from "../lib/ipc";
import type { Settings } from "../types/luminapane";
import { GlassPanel } from "./LiquidGlassCanvas";
import LoginView from "./LoginView";
import SetupWizard, { WIZARD_STEPS } from "./SetupWizard";
import { LogoMark } from "./ui";

type Phase = "loading" | "login" | "wizard";

/** The glass dialog shown at launch: sign in first, then the one-time setup wizard. */
export default function Welcome() {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("loading");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [step, setStep] = useState(1);

  useEffect(() => {
    Promise.all([ipc.authStatus(), ipc.getSettings()])
      .then(([auth, s]) => {
        setSettings(s);
        setPhase(!auth.needsLogin && !s.setupDone ? "wizard" : "login");
      })
      .catch(console.error);
  }, []);

  async function afterLogin() {
    const s = await ipc.getSettings();
    setSettings(s);
    if (s.setupDone) await ipc.finishLogin();
    else setPhase("wizard");
  }

  return (
    <div className="welcome-root">
      <GlassPanel radius={26} minOpacity={0.8} className="welcome">
        <header className="welcome-head" data-tauri-drag-region>
          <LogoMark size={20} />
          <strong>LuminaPane</strong>
          <span className="spacer" />
          {phase === "wizard" && (
            <span className="welcome-step">{t("wizard.step", { n: String(step), total: String(WIZARD_STEPS) })}</span>
          )}
          <button className="welcome-close" onClick={() => void ipc.quit()} aria-label={t("welcome.close")}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="welcome-body">
          {phase === "login" && <LoginView onDone={afterLogin} />}
          {phase === "wizard" && settings && (
            <SetupWizard
              settings={settings}
              onChange={setSettings}
              step={step}
              onStep={setStep}
              onFinish={() => ipc.completeSetup()}
            />
          )}
        </div>
      </GlassPanel>
    </div>
  );
}

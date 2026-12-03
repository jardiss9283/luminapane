// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { ipc } from "../lib/ipc";
import type { AppInfo, AuthState } from "../types/luminapane";
import { LogoMark } from "./ui";

type Mode = "signin" | "signup";
type Step = "choose" | "name";

export default function LoginScreen() {
  const { t } = useI18n();
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [mode, setMode] = useState<Mode>("signin");
  const [step, setStep] = useState<Step>("choose");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ipc.authStatus().then(setAuth).catch((e) => setError(String(e)));
    ipc.appInfo().then(setInfo).catch(() => undefined);
  }, []);

  function report(e: unknown) {
    const message = String(e);
    if (!/cancelled/i.test(message)) setError(message);
  }

  // Google handles both cases: a new account is created the first time someone signs in.
  async function continueWithGoogle() {
    setBusy(true);
    setError(null);
    try {
      const profile = await ipc.signInGoogle();
      if (mode === "signup") {
        setDisplayName(profile.name);
        setStep("name");
      } else {
        await ipc.finishLogin();
      }
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }

  async function createProfile() {
    const name = displayName.trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    try {
      await ipc.setDisplayName(name);
      await ipc.finishLogin();
    } catch (e) {
      report(e);
      setBusy(false);
    }
  }

  async function continueAsGuest() {
    setBusy(true);
    setError(null);
    try {
      await ipc.authSkip();
      await ipc.finishLogin();
    } catch (e) {
      report(e);
      setBusy(false);
    }
  }

  const notConfigured = auth !== null && !auth.googleConfigured;
  const signingUp = mode === "signup";

  if (step === "name") {
    return (
      <main className="login">
        <LogoMark size={72} />
        <h1>{t("login.nameTitle")}</h1>
        <label className="field login-field">
          <span>{t("login.nameField")}</span>
          <input
            value={displayName}
            maxLength={40}
            autoFocus
            onChange={(e) => setDisplayName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void createProfile()}
          />
        </label>
        <button className="btn btn-primary" onClick={createProfile} disabled={busy || !displayName.trim()}>
          {t("login.nameCreate")}
        </button>
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
      </main>
    );
  }

  return (
    <main className="login">
      <LogoMark size={64} />
      <div className="seg login-tabs">
        <button aria-pressed={!signingUp} onClick={() => setMode("signin")} disabled={busy}>
          {t("login.tabSignIn")}
        </button>
        <button aria-pressed={signingUp} onClick={() => setMode("signup")} disabled={busy}>
          {t("login.tabSignUp")}
        </button>
      </div>
      <h1>{signingUp ? t("login.titleSignUp") : t("login.titleSignIn")}</h1>
      <p className="login-sub">{signingUp ? t("login.subSignUp") : t("login.subSignIn")}</p>

      <button className="btn btn-primary" onClick={continueWithGoogle} disabled={busy || notConfigured}>
        {busy ? t("login.waiting") : signingUp ? t("login.googleUp") : t("login.googleIn")}
      </button>
      {busy && (
        <button className="btn btn-quiet" onClick={() => void ipc.authCancel()}>
          {t("login.cancel")}
        </button>
      )}
      {!busy && (
        <button className="btn btn-quiet" onClick={continueAsGuest}>
          {t("login.guest")}
        </button>
      )}

      {notConfigured && <p className="login-note">{t("login.notConfigured")}</p>}
      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      {info && <footer className="login-foot">{t("login.madeBy", { author: info.author })}</footer>}
    </main>
  );
}

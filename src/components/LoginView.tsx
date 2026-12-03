// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { ipc } from "../lib/ipc";
import type { AuthState } from "../types/luminapane";

type Mode = "signin" | "signup";

interface Props {
  /** Called once the user is signed in, has signed up, or chose to continue without an account. */
  onDone: () => Promise<void>;
}

export default function LoginView({ onDone }: Props) {
  const { t } = useI18n();
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [mode, setMode] = useState<Mode>("signin");
  const [naming, setNaming] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devId, setDevId] = useState("");
  const [devSecret, setDevSecret] = useState("");

  useEffect(() => {
    ipc.authStatus().then(setAuth).catch((e) => setError(String(e)));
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
        setNaming(true);
      } else {
        await onDone();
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
      await onDone();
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
      await onDone();
    } catch (e) {
      report(e);
      setBusy(false);
    }
  }

  async function saveDeveloperConfig() {
    setError(null);
    try {
      await ipc.saveGoogleConfig(devId, devSecret);
      setAuth(await ipc.authStatus());
    } catch (e) {
      setError(String(e));
    }
  }

  const notConfigured = auth !== null && !auth.googleConfigured;
  const signingUp = mode === "signup";

  if (naming) {
    return (
      <div className="login">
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
      </div>
    );
  }

  return (
    <div className="login">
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
      {busy ? (
        <button className="btn btn-quiet" onClick={() => void ipc.authCancel()}>
          {t("login.cancel")}
        </button>
      ) : (
        <button className="btn btn-quiet" onClick={continueAsGuest}>
          {t("login.guest")}
        </button>
      )}

      {notConfigured && (
        <div className="login-note-box">
          <p className="login-note">{t("login.notConfigured")}</p>
          <details>
            <summary>{t("login.devTitle")}</summary>
            <p className="login-note">{t("login.devHelp")}</p>
            <label className="field">
              <span>{t("login.devId")}</span>
              <input value={devId} onChange={(e) => setDevId(e.target.value)} placeholder="….apps.googleusercontent.com" />
            </label>
            <label className="field">
              <span>{t("login.devSecret")}</span>
              <input type="password" value={devSecret} onChange={(e) => setDevSecret(e.target.value)} />
            </label>
            <button className="btn btn-quiet" onClick={saveDeveloperConfig} disabled={!devId.trim()}>
              {t("login.devSave")}
            </button>
          </details>
        </div>
      )}
      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

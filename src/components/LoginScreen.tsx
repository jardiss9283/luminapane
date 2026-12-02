// LuminaPane (c) 2026 Jardar Røste Kise, MIT
import { useEffect, useState } from "react";
import { ipc } from "../lib/ipc";
import type { AuthState } from "../types/luminapane";
import { LogoMark } from "./ui";

export default function LoginScreen() {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ipc.authStatus().then(setAuth).catch((e) => setError(String(e)));
  }, []);

  async function signInWithGoogle() {
    setBusy(true);
    setError(null);
    try {
      await ipc.signInGoogle();
      await ipc.finishLogin();
    } catch (e) {
      setError(String(e));
    } finally {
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
      setError(String(e));
      setBusy(false);
    }
  }

  const notConfigured = auth !== null && !auth.googleConfigured;

  return (
    <main className="login">
      <LogoMark size={72} />
      <h1>LuminaPane</h1>
      <p className="login-sub">Sign in to start. Your name and email stay on this PC.</p>

      <button className="btn btn-primary" onClick={signInWithGoogle} disabled={busy || notConfigured}>
        {busy ? "Finish signing in in your browser…" : "Sign in with Google"}
      </button>
      <button className="btn btn-quiet" onClick={continueAsGuest} disabled={busy}>
        Continue without signing in
      </button>

      {notConfigured && (
        <p className="login-note">
          Google sign-in is not set up in this build yet. Add your Google client ID (see the README) or continue
          without signing in.
        </p>
      )}
      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}

      <footer className="login-foot">Made by Jardar Røste Kise</footer>
    </main>
  );
}

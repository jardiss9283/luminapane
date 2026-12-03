// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { bus } from "../engine/EventBus";
import { useI18n } from "../i18n";

const LENGTHS = [5, 15, 25, 45];

function format(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Focus timer. Click the time to change its length while it is stopped. */
export default function TimerWidget() {
  const { t } = useI18n();
  const [minutes, setMinutes] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60_000);
  const [endsAt, setEndsAt] = useState<number | null>(null);

  const running = endsAt !== null;
  const idle = !running && remaining === minutes * 60_000;

  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const left = endsAt - Date.now();
      if (left <= 0) {
        setEndsAt(null);
        setRemaining(minutes * 60_000);
        bus.emit("toast", { message: t("toast.timerDone") });
      } else {
        setRemaining(left);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt, minutes, t]);

  function cycleLength() {
    if (!idle) return;
    const next = LENGTHS[(LENGTHS.indexOf(minutes) + 1) % LENGTHS.length];
    setMinutes(next);
    setRemaining(next * 60_000);
  }

  function toggle() {
    if (endsAt !== null) {
      setRemaining(Math.max(0, endsAt - Date.now()));
      setEndsAt(null);
    } else {
      setEndsAt(Date.now() + remaining);
    }
  }

  function reset() {
    setEndsAt(null);
    setRemaining(minutes * 60_000);
  }

  return (
    <div className="dock-timer">
      <button className="timer-time" onClick={cycleLength} disabled={!idle} aria-label={t("timer.length")}>
        {format(remaining)}
      </button>
      <button className="timer-btn" onClick={toggle} aria-label={running ? t("timer.pause") : t("timer.start")}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          {running ? (
            <>
              <rect x="3" y="2" width="3" height="10" rx="1" fill="currentColor" />
              <rect x="8" y="2" width="3" height="10" rx="1" fill="currentColor" />
            </>
          ) : (
            <path d="M3.5 1.8v10.4l8.5-5.2z" fill="currentColor" />
          )}
        </svg>
      </button>
      {!idle && (
        <button className="timer-btn" onClick={reset} aria-label={t("timer.reset")}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}

// LuminaPane (c) 2026 Thor, MIT
import { useClock } from "../lib/hooks";

export default function ClockWidget() {
  const now = useClock();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className="dock-clock">
      <span className="dock-time">{time}</span>
      <span className="dock-date">{date}</span>
    </div>
  );
}

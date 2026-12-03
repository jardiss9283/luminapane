// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { bus, type BusEvents } from "../engine/EventBus";

/** Short messages that cover the dock capsule for a moment. */
export default function ToastOverlay() {
  const [toast, setToast] = useState<BusEvents["toast"] | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const off = bus.on("toast", (payload) => {
      setToast(payload);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setToast(null), 2600);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.kind ?? "info"}`} role="status">
      {toast.message}
    </div>
  );
}

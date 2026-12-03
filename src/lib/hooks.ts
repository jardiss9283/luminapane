// LuminaPane (c) 2026 Thor, MIT
import { useEffect, useState } from "react";
import { hub } from "../engine/DataHub";

export function useClock(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Latest value of a DataHub source, or null until the first reading arrives. */
export function useData<T>(key: string): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => hub.subscribe<T>(key, setValue), [key]);
  return value;
}

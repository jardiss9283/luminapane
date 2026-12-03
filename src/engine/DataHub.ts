// LuminaPane (c) 2026 Thor, MIT
import { ipc } from "../lib/ipc";
import type { SystemStats } from "../types/luminapane";

type Listener<T> = (value: T) => void;

interface Source<T> {
  fetch: () => Promise<T>;
  intervalMs: number;
}

interface Entry {
  source: Source<unknown>;
  value: unknown;
  hasValue: boolean;
  listeners: Set<Listener<unknown>>;
  timer: number | null;
  inflight: boolean;
}

/**
 * Shared polling for widget data. A source is polled only while at least one
 * widget is subscribed, and every subscriber shares the same request.
 */
class DataHub {
  private entries = new Map<string, Entry>();

  register<T>(key: string, source: Source<T>): void {
    this.entries.set(key, {
      source: source as Source<unknown>,
      value: undefined,
      hasValue: false,
      listeners: new Set(),
      timer: null,
      inflight: false,
    });
  }

  subscribe<T>(key: string, listener: Listener<T>): () => void {
    const entry = this.entries.get(key);
    if (!entry) throw new Error(`Unknown data source: ${key}`);
    const wrapped = listener as Listener<unknown>;
    entry.listeners.add(wrapped);
    if (entry.hasValue) wrapped(entry.value);
    if (entry.timer === null) {
      void this.poll(entry);
      entry.timer = window.setInterval(() => void this.poll(entry), entry.source.intervalMs);
    }
    return () => {
      entry.listeners.delete(wrapped);
      if (entry.listeners.size === 0 && entry.timer !== null) {
        window.clearInterval(entry.timer);
        entry.timer = null;
      }
    };
  }

  private async poll(entry: Entry): Promise<void> {
    if (entry.inflight) return;
    entry.inflight = true;
    try {
      const value = await entry.source.fetch();
      entry.value = value;
      entry.hasValue = true;
      entry.listeners.forEach((listener) => listener(value));
    } catch {
      // Keep showing the last good value.
    } finally {
      entry.inflight = false;
    }
  }
}

export const hub = new DataHub();

hub.register<SystemStats>("systemStats", { fetch: () => ipc.systemStats(), intervalMs: 2000 });

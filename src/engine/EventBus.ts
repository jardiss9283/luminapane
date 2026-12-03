// LuminaPane (c) 2026 Thor, MIT
import type { Theme } from "../types/luminapane";

/** Every event that can travel on the bus, with its payload type. */
export interface BusEvents {
  "theme:changed": Theme;
  toast: { message: string; kind?: "info" | "error" };
}

type Handler = (payload: unknown) => void;

class EventBus {
  private handlers = new Map<string, Set<Handler>>();

  /** Subscribes to an event. Returns a function that unsubscribes. */
  on<K extends keyof BusEvents>(event: K, handler: (payload: BusEvents[K]) => void): () => void {
    const set = this.handlers.get(event) ?? new Set<Handler>();
    const wrapped = handler as unknown as Handler;
    set.add(wrapped);
    this.handlers.set(event, set);
    return () => {
      set.delete(wrapped);
    };
  }

  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]): void {
    this.handlers.get(event)?.forEach((handler) => handler(payload));
  }
}

export const bus = new EventBus();

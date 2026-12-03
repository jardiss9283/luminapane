// LuminaPane (c) 2026 Thor, MIT
import type { ReactNode } from "react";
import { useI18n } from "../i18n";
import type { TKey } from "../i18n/translations";
import { ipc } from "../lib/ipc";

const stroke = { fill: "none", stroke: "#fff", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

interface AppDef {
  id: string;
  labelKey: TKey;
  bg: string;
  glyph: ReactNode;
}

/** Ids must match the Rust allow-list in `launch_app`. The artwork is original. */
const APPS: AppDef[] = [
  {
    id: "files",
    labelKey: "app.files",
    bg: "#e9a92b",
    glyph: <path d="M3 8a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#fff" fillOpacity=".92" />,
  },
  {
    id: "browser",
    labelKey: "app.browser",
    bg: "#2f8cff",
    glyph: (
      <g {...stroke}>
        <circle cx="12" cy="12" r="8" />
        <path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16" />
      </g>
    ),
  },
  {
    id: "terminal",
    labelKey: "app.terminal",
    bg: "#2a2f3d",
    glyph: (
      <g {...stroke}>
        <path d="M7 9l3.5 3L7 15" />
        <path d="M13 16h4" />
      </g>
    ),
  },
  {
    id: "calculator",
    labelKey: "app.calculator",
    bg: "#f0703a",
    glyph: (
      <g {...stroke}>
        <rect x="6.5" y="4" width="11" height="16" rx="2" />
        <path d="M9 8h6" />
        <path d="M9.5 12h.01M12 12h.01M14.5 12h.01M9.5 16h.01M12 16h.01M14.5 16h.01" strokeWidth="2.2" />
      </g>
    ),
  },
  {
    id: "notepad",
    labelKey: "app.notepad",
    bg: "#47b583",
    glyph: (
      <g {...stroke}>
        <rect x="6.5" y="4" width="11" height="16" rx="2" />
        <path d="M9 9h6M9 12.5h6M9 16h3" />
      </g>
    ),
  },
  {
    id: "settings",
    labelKey: "app.settings",
    bg: "#7b8499",
    glyph: (
      <g {...stroke}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18" />
      </g>
    ),
  },
];

export default function AppsWidget() {
  const { t } = useI18n();
  return (
    <div className="dock-apps">
      {APPS.map((app) => (
        <button
          key={app.id}
          className="app-tile"
          style={{ background: app.bg }}
          title={t(app.labelKey)}
          aria-label={t(app.labelKey)}
          onClick={() => void ipc.launchApp(app.id).catch(console.error)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {app.glyph}
          </svg>
        </button>
      ))}
    </div>
  );
}

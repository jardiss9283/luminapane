// LuminaPane (c) 2026 Jardar Røste Kise, MIT
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { windowLabel } from "./lib/ipc";
import "./index.css";

document.body.dataset.window = windowLabel();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// LuminaPane (c) 2026 Thor, MIT
import { useData } from "../lib/hooks";
import type { SystemStats } from "../types/luminapane";

export default function SystemWidget() {
  const stats = useData<SystemStats>("systemStats");
  if (!stats) return null;
  return (
    <div className="dock-stats">
      <span>CPU {Math.round(stats.cpuPercent)}%</span>
      <span>RAM {Math.round(stats.memPercent)}%</span>
    </div>
  );
}

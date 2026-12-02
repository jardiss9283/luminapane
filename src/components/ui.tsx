// LuminaPane (c) 2026 Jardar Røste Kise, MIT
import { useId } from "react";
import type { AuthProfile } from "../types/luminapane";

export function LogoMark({ size = 28 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6f8cff" />
          <stop offset="1" stopColor="#b48cff" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#g${id})`} />
      <rect x="18" y="20" width="28" height="24" rx="7" fill="rgba(255,255,255,.28)" stroke="rgba(255,255,255,.85)" strokeWidth="2" />
    </svg>
  );
}

export function Avatar({ profile, size = 40 }: { profile: AuthProfile | null; size?: number }) {
  if (profile?.picture) {
    return (
      <img className="avatar" src={profile.picture} width={size} height={size} alt="" referrerPolicy="no-referrer" />
    );
  }
  const initial = (profile?.name || profile?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <div className="avatar avatar-fallback" style={{ width: size, height: size }}>
      {initial}
    </div>
  );
}

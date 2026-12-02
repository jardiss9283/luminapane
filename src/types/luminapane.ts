// LuminaPane (c) 2026 Jardar Røste Kise, MIT
export interface AuthProfile {
  email: string;
  name: string;
  picture?: string | null;
}

export interface AuthState {
  signedIn: boolean;
  skipped: boolean;
  needsLogin: boolean;
  profile: AuthProfile | null;
  googleConfigured: boolean;
}

export interface AppInfo {
  name: string;
  version: string;
  author: string;
  contact: string;
  license: string;
}

# LuminaPane

A floating glass dock and widget bar for Windows 10/11 (x64).
Built with Tauri v2 (Rust), React 19 and TypeScript.

Author: Thor, jardarrostekise@gmail.com. License: MIT.

## Status

Batch 2 of 4 done: project setup, sign-in, dock and menu (batch 1), plus settings storage,
Win32 overlay helpers, taskbar hide/restore and live CPU/RAM readout (batch 2).
Screen capture for real glass, app enumeration, media, and the widgets come next.

## Google sign-in setup

1. Open Google Cloud Console, create a project, then create an OAuth client of type **Desktop app**.
2. Put the client ID (and the client secret Google shows for it) in
   `%APPDATA%\com.thor.luminapane\config.json`:
   ```json
   { "google_client_id": "xxxx.apps.googleusercontent.com", "google_client_secret": "..." }
   ```
   For release builds you can instead set the build-time variables
   `LUMINAPANE_GOOGLE_CLIENT_ID` and `LUMINAPANE_GOOGLE_CLIENT_SECRET`.
3. LuminaPane asks only for your name, email and profile picture. It keeps no tokens.

## Build on Windows

Requirements: Node 20+, Rust stable (MSVC toolchain), WebView2.

```bash
npm install
npm run tauri dev      # run in development
npm run tauri build    # installer: src-tauri/target/release/bundle/nsis/
```

## Build without a local setup

Push this folder to a GitHub repository, add the two Google secrets
(optional), then run the **release** workflow from the Actions tab.
It builds the Windows installer and attaches it to a draft release.

## Icons

The icons in `src-tauri/icons` are generated placeholders. Replace them with
your own artwork: `npm run tauri icon path/to/logo.png`.

## Hiding the Windows taskbar

Off by default. Turn it on from the LuminaPane menu. To get the taskbar back:

- press **Ctrl + Alt + Shift + R**, or
- tray icon > **Restore Windows taskbar**, or
- if LuminaPane was killed and the taskbar is still gone:
  `powershell -ExecutionPolicy Bypass -File .\scripts\win-helper.ps1 -RestoreTaskbar`

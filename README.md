# LuminaPane

A floating glass dock and widget bar for Windows 10/11 (x64).
Built with Tauri v2 (Rust), React 19 and TypeScript.

Author: Jardar Røste Kise, jardarrostekise@gmail.com. License: MIT.

## Status

Batch 1 of 4: project setup, sign-in window, dock window and menu.
Glass shaders, Win32 modules and widgets arrive in the next batches.

## Google sign-in setup

1. Open Google Cloud Console, create a project, then create an OAuth client of type **Desktop app**.
2. Put the client ID (and the client secret Google shows for it) in
   `%APPDATA%\com.jardarkise.luminapane\config.json`:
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

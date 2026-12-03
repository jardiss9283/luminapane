# LuminaPane

A floating glass dock and widget bar for Windows 10/11 (x64).
Built with Tauri v2 (Rust), React 19 and TypeScript.

Author: Thor, jardarrostekise@gmail.com. License: MIT.

## What it does today

- Sign in or sign up with Google (or continue without an account).
- First-launch wizard: language, glass tint and strength, widgets.
- Wide glass dock above the taskbar with quick-launch tiles, widget cards and a menu: settings, widgets, taskbar hide/restore, sign out.
- Widgets you can switch on and off: quick launch, clock, weather, timer, battery, CPU/RAM.
- English and Norwegian, six glass tints and glass strength.

Still to come: refraction of the real desktop (screen capture), running-app icons and window animations, volume/brightness/media, calendar, clipboard.

## Make Google sign-in work for everyone

Follow [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md). It takes about ten minutes, once.

## Build on Windows

Requirements: Node 20+, Rust stable (MSVC toolchain), WebView2.

```bash
npm install
npm run tauri dev      # run in development
npm run tauri build    # installer: src-tauri/target/release/bundle/nsis/
```

## Build without a local setup

Push this folder to a GitHub repository, add the two Google secrets, then run the
**release** workflow from the Actions tab. It builds the Windows installer and attaches
it to a draft release.

## Hiding the Windows taskbar

Off by default. Turn it on from the LuminaPane menu. To get the taskbar back:

- press **Ctrl + Alt + Shift + R**, or
- tray icon > **Restore Windows taskbar**, or
- if LuminaPane was killed and the taskbar is still gone:
  `powershell -ExecutionPolicy Bypass -File .\scripts\win-helper.ps1 -RestoreTaskbar`

## Weather

The weather widget sends your city name to Open-Meteo (free, no key). Check their terms
before using it in a commercial product.

## Icons

The icons in `src-tauri/icons` are generated placeholders. Replace them with
your own artwork: `npm run tauri icon path/to/logo.png`.

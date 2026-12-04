# LuminaPane

Floating widget dock that replaces the Windows 10/11 taskbar (x64).

By Thor, jardarrostekise@gmail.com. MIT License.

LuminaPane is a modified version of [WinGlass](https://github.com/Ayoub-Yone/WinGlass) by Ayoub-Yone
(MIT License). See [CREDITS.md](CREDITS.md) and [LICENSE](LICENSE).

1. Build the installer (see "Build from source" below, or run the **release** workflow on GitHub).
2. Run `LuminaPane_<version>_x64-setup.exe`. If SmartScreen warns you, click **More info**, then **Run anyway**.
3. The bar appears at the bottom of the screen. Press **Ctrl + Alt + Shift + R** at any time to get the Windows taskbar back.

## Google sign-in

The first-launch wizard has a Sign in / Sign up step. It needs a Google client, made once:
see [docs/GOOGLE_SETUP.md](docs/GOOGLE_SETUP.md).

## Supported systems (x64)

- **Windows 11** and **Windows 10**: every feature. Live liquid glass needs Windows 10 version 2004 or later; on older builds the dock keeps a frosted surface.
- **Windows 8.1**: experimental, not yet tested on a real PC. The dock starts with the frosted surface. It needs the WebView2 runtime (version 109, the last one for Windows 8.1) and the Universal C Runtime update (KB2999226).

## Verify a download

To compare an installer with a hash you were given:

```powershell
Get-FileHash .\LuminaPane_*_x64-setup.exe -Algorithm SHA256
```

## Good to know

- **Ctrl + Alt + Shift + R** restores the Windows taskbar at any time (also: right-click the dock › "Restore and quit").
- **Hide the dock automatically** (Settings › Dock): the bar hides when the cursor moves away and comes back at the bottom edge of any screen.
- No telemetry. Your data stays in `%APPDATA%\luminapane`.
- The app's interface is in English, French and 10 other languages (Settings › General).

## Build from source

Requirements: Windows 10/11 x64, Node 20+, Rust stable (MSVC), WebView2.

```bash
npm ci
npm run build                       # TypeScript check + bundle
cd src-tauri && cargo test --lib    # backend tests
cd .. && npm run tauri build        # NSIS + MSI installers in <target>/release/bundle/
npm run tauri dev                   # run in development
```

Standard release profile (`opt-level = "z"`, thin LTO, stripped symbols), no packer and no unusual linker options. The executable embeds a Windows manifest: `asInvoker` (never admin rights) and the supported Windows versions.

Stack: Tauri v2 (Rust, `windows` crate), React 19, TypeScript, Tailwind CSS v4, WebGL2.

## Antivirus transparency

An unsigned NSIS installer is sometimes flagged by one or two antivirus heuristics (false positive). These are the sensitive system APIs LuminaPane uses, and why:

| API | Why | When |
|---|---|---|
| DXGI desktop duplication + `WDA_EXCLUDEFROMCAPTURE` | The liquid glass shows what is behind the dock. Frames stay in memory, never saved or sent. | Liquid glass theme or Settings open, Windows 10 2004+ |
| `SetWinEventHook` (out of process) | Know which window comes to the foreground, to hide the dock in front of a fullscreen game. | Always |
| `SetWindowsHookEx(WH_MOUSE_LL)`, read-only | Spot a click on a window's Minimize button for the window animation. | Only when window animations are on |
| `SendInput` | Ctrl+V to paste a clipboard item back, media keys, Windows key. | On a user click |
| `AddClipboardFormatListener` | Clipboard history. Copies from password managers are ignored. | Only with the Clipboard widget |
| Registry `NotifyIconSettings` / `TrayNotify\IconStreams` | List the hidden notification-area icons. | When the ^ chevron opens |
| SetupAPI, `DeviceIoControl` (disk number), `CM_Request_Device_EjectW` | List USB sticks and drives, "Safely remove hardware". Nothing is forced: a drive in use is refused. | Only with the Eject USB widget |

LuminaPane never reads or writes another process's memory, injects no code and creates no remote threads. Network: GitHub Releases (updates) and the services you configure (Open-Meteo weather by default). No telemetry.

## Code signing

The installers are not code-signed, so SmartScreen may warn you: click **More info**, then **Run anyway**.
There is no automatic updater. New versions are installed by hand. LuminaPane collects no personal data.
Signing in with Google keeps your name, email and picture in `%APPDATA%\luminapane\account.json` on your own PC.

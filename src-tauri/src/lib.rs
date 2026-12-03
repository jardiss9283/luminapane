// LuminaPane (c) 2026 Thor, MIT
mod auth;
mod commands;
mod layout;
mod storage;
mod win32;

use std::{
    sync::Mutex,
    time::{Duration, Instant},
};

use storage::settings::SettingsStore;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

pub const APP_NAME: &str = "LuminaPane";
pub const AUTHOR: &str = "Thor";
pub const CONTACT_EMAIL: &str = "jardarrostekise@gmail.com";
pub const LICENSE: &str = "MIT";

pub fn run() {
    // The Windows taskbar must never stay hidden after a crash.
    std::panic::set_hook(Box::new(|info| {
        win32::taskbar::emergency_restore();
        eprintln!("LuminaPane panic: {info}");
    }));

    let app = tauri::Builder::default()
        // Must be registered first: a second launch just brings up the running instance.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let _ = layout::show_active(app);
        }))
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::app_info,
            commands::auth_status,
            commands::auth_sign_in_google,
            commands::auth_skip,
            commands::auth_sign_out,
            commands::finish_login,
            commands::set_dock_expanded,
            commands::quit_app,
            commands::get_settings,
            commands::set_hide_taskbar,
            commands::set_appearance,
            commands::set_widgets,
            commands::auth_cancel,
            commands::auth_set_display_name,
            commands::auth_save_google_config,
            commands::complete_setup,
            commands::launch_app,
            commands::system_stats,
        ])
        .on_window_event(|window, event| {
            // Closing the sign-in window before signing in quits the app; afterwards it just hides.
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "login" {
                    let app = window.app_handle();
                    if layout::welcome_pending(app) {
                        app.exit(0);
                    } else {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
        })
        .setup(|app| {
            let handle = app.handle().clone();
            app.manage(SettingsStore::load(&handle)?);
            if app.state::<SettingsStore>().get().hide_taskbar {
                win32::taskbar::set_hidden(true);
            }
            register_emergency_hotkey(&handle)?;
            build_tray(&handle)?;
            layout::show_active(&handle)?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building LuminaPane");

    app.run(|_app, event| {
        if let tauri::RunEvent::Exit = event {
            win32::taskbar::restore_all();
        }
    });
}

/// Brings the Windows taskbar back and remembers that choice.
/// Does nothing at all (no flicker, no disk write) if the taskbar is already visible.
pub fn restore_taskbar_now(app: &AppHandle) {
    let changed = win32::taskbar::restore_all();
    let store = app.state::<SettingsStore>();
    let was_saved_hidden = store.get().hide_taskbar;
    if was_saved_hidden {
        let _ = store.update(|s| s.hide_taskbar = false);
    }
    if changed || was_saved_hidden {
        layout::refresh(app);
        let _ = app.emit("taskbar-restored", ());
    }
}

/// Holding the hotkey makes Windows repeat it; only the first press counts.
fn hotkey_is_repeat() -> bool {
    static LAST: Mutex<Option<Instant>> = Mutex::new(None);
    let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
    let now = Instant::now();
    if let Some(previous) = *last {
        if now.duration_since(previous) < Duration::from_millis(800) {
            return true;
        }
    }
    *last = Some(now);
    false
}

/// Ctrl+Alt+Shift+R restores the Windows taskbar at any time.
fn register_emergency_hotkey(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    app.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, _shortcut, event| {
                if event.state() == ShortcutState::Pressed && !hotkey_is_repeat() {
                    restore_taskbar_now(app);
                }
            })
            .build(),
    )?;
    let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SHIFT), Code::KeyR);
    if let Err(e) = app.global_shortcut().register(shortcut) {
        // Another app owns the shortcut. The tray menu still offers the same action.
        eprintln!("LuminaPane: could not register the restore hotkey: {e}");
    }
    Ok(())
}

/// The tray icon is the always-available way to restore the taskbar, sign out or quit,
/// even if the dock window is hidden.
fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show LuminaPane", true, None::<&str>)?;
    let restore = MenuItem::with_id(app, "restore", "Restore Windows taskbar", true, None::<&str>)?;
    let sign_out = MenuItem::with_id(app, "signout", "Sign out", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit LuminaPane", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &restore, &sign_out, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip(APP_NAME)
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                let _ = layout::show_active(app);
            }
            "restore" => restore_taskbar_now(app),
            "signout" => {
                let _ = auth::sign_out(app);
                let _ = layout::show_login(app);
            }
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

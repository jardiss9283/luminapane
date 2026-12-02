// LuminaPane (c) 2026 Thor, MIT
mod auth;
mod commands;
mod layout;
mod storage;
mod win32;

use storage::settings::SettingsStore;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

pub const APP_NAME: &str = "LuminaPane";
pub const AUTHOR: &str = "Thor";
pub const CONTACT_EMAIL: &str = "jardarrostekise@gmail.com";
pub const LICENSE: &str = "MIT";

pub fn run() {
    // The Windows taskbar must never stay hidden after a crash.
    std::panic::set_hook(Box::new(|info| {
        win32::taskbar::restore_all();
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
            commands::system_stats,
        ])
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
pub fn restore_taskbar_now(app: &AppHandle) {
    win32::taskbar::restore_all();
    let _ = app.state::<SettingsStore>().update(|s| s.hide_taskbar = false);
    layout::refresh(app);
}

/// Ctrl+Alt+Shift+R restores the Windows taskbar at any time.
fn register_emergency_hotkey(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    app.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, _shortcut, event| {
                if event.state() == ShortcutState::Pressed {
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

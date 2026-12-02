// LuminaPane (c) 2026 Jardar Røste Kise, MIT
mod auth;
mod commands;
mod layout;

use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle,
};

pub const APP_NAME: &str = "LuminaPane";
pub const AUTHOR: &str = "Jardar Røste Kise";
pub const CONTACT_EMAIL: &str = "jardarrostekise@gmail.com";
pub const LICENSE: &str = "MIT";

pub fn run() {
    tauri::Builder::default()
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
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            build_tray(&handle)?;
            layout::show_active(&handle)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running LuminaPane");
}

/// The tray icon is the always-available way to quit or sign out,
/// even if the dock window is hidden.
fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show LuminaPane", true, None::<&str>)?;
    let sign_out = MenuItem::with_id(app, "signout", "Sign out", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit LuminaPane", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &sign_out, &quit])?;

    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip(APP_NAME)
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                let _ = layout::show_active(app);
            }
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

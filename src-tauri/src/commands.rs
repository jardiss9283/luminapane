// LuminaPane (c) 2026 Thor, MIT
use serde::Serialize;
use tauri::{AppHandle, Manager};

use crate::auth::{self, AuthState, Profile};
use crate::layout;
use crate::storage::settings::{Settings, SettingsStore};
use crate::win32::{taskbar, telemetry};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    name: &'static str,
    version: String,
    author: &'static str,
    contact: &'static str,
    license: &'static str,
}

#[tauri::command]
pub fn app_info(app: AppHandle) -> AppInfo {
    AppInfo {
        name: crate::APP_NAME,
        version: app.package_info().version.to_string(),
        author: crate::AUTHOR,
        contact: crate::CONTACT_EMAIL,
        license: crate::LICENSE,
    }
}

#[tauri::command]
pub fn auth_status(app: AppHandle) -> AuthState {
    auth::state(&app)
}

#[tauri::command]
pub async fn auth_sign_in_google(app: AppHandle) -> Result<Profile, String> {
    auth::sign_in_google(&app).await
}

#[tauri::command]
pub fn auth_skip(app: AppHandle) -> Result<(), String> {
    auth::skip(&app)
}

/// Clears the saved profile and returns to the sign-in window.
#[tauri::command]
pub fn auth_sign_out(app: AppHandle) -> Result<(), String> {
    auth::sign_out(&app)?;
    layout::show_login(&app).map_err(|e| e.to_string())
}

/// Called by the sign-in window once the user is signed in or has skipped.
#[tauri::command]
pub fn finish_login(app: AppHandle) -> Result<(), String> {
    layout::show_dock(&app).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_dock_expanded(app: AppHandle, expanded: bool) -> Result<(), String> {
    let dock = app
        .get_webview_window("dock")
        .ok_or_else(|| "dock window not found".to_string())?;
    layout::layout_dock(&dock, expanded).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Settings {
    app.state::<SettingsStore>().get()
}

#[tauri::command]
pub fn set_hide_taskbar(app: AppHandle, hidden: bool) -> Result<Settings, String> {
    taskbar::set_hidden(hidden);
    let settings = app
        .state::<SettingsStore>()
        .update(|s| s.hide_taskbar = hidden)?;
    layout::refresh(&app);
    Ok(settings)
}

#[tauri::command]
pub fn system_stats() -> Result<telemetry::SystemStats, String> {
    telemetry::read()
}

const TINTS: [&str; 6] = ["crystal", "azure", "violet", "mint", "smoked", "rose"];

/// Saves language, glass tint and glass strength after validating them.
#[tauri::command]
pub fn set_appearance(
    app: AppHandle,
    language: String,
    tint: String,
    glass_opacity: f32,
) -> Result<Settings, String> {
    if !matches!(language.as_str(), "" | "en" | "nb") {
        return Err("Unsupported language.".to_string());
    }
    if !TINTS.contains(&tint.as_str()) {
        return Err("Unknown glass tint.".to_string());
    }
    if !glass_opacity.is_finite() {
        return Err("Invalid glass opacity.".to_string());
    }
    let opacity = glass_opacity.clamp(0.1, 0.8);
    app.state::<SettingsStore>().update(|s| {
        s.language = language;
        s.tint = tint;
        s.glass_opacity = opacity;
    })
}

#[tauri::command]
pub fn auth_cancel() {
    auth::cancel();
}

#[tauri::command]
pub fn auth_set_display_name(app: AppHandle, name: String) -> Result<Profile, String> {
    auth::set_display_name(&app, &name)
}

const WIDGET_IDS: [&str; 6] = ["apps", "clock", "system", "battery", "timer", "weather"];

/// Chooses which widgets the dock shows, and the weather city.
#[tauri::command]
pub fn set_widgets(app: AppHandle, widgets: Vec<String>, weather_city: String) -> Result<Settings, String> {
    let mut chosen: Vec<String> = Vec::new();
    for id in widgets {
        if !WIDGET_IDS.contains(&id.as_str()) {
            return Err(format!("Unknown widget: {id}"));
        }
        if !chosen.contains(&id) {
            chosen.push(id);
        }
    }
    let city = weather_city.trim().to_string();
    if city.chars().count() > 80 || city.chars().any(|c| c.is_control()) {
        return Err("Invalid city name.".to_string());
    }
    app.state::<SettingsStore>().update(|s| {
        s.widgets = chosen;
        s.weather_city = city;
    })
}

#[tauri::command]
pub fn auth_save_google_config(app: AppHandle, client_id: String, client_secret: String) -> Result<(), String> {
    auth::save_google_config(&app, &client_id, &client_secret)
}

/// Marks the first-launch wizard as finished and opens the dock.
#[tauri::command]
pub fn complete_setup(app: AppHandle) -> Result<(), String> {
    app.state::<SettingsStore>().update(|s| s.setup_done = true)?;
    layout::show_dock(&app).map_err(|e| e.to_string())
}

/// Starts one of a fixed set of Windows apps. Only these ids are accepted.
#[tauri::command]
pub fn launch_app(id: String) -> Result<(), String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let target = match id.as_str() {
        "files" => "explorer.exe",
        "browser" => "microsoft-edge:",
        "terminal" => "wt.exe",
        "calculator" => "calc.exe",
        "notepad" => "notepad.exe",
        "settings" => "ms-settings:",
        _ => return Err("Unknown app.".to_string()),
    };
    std::process::Command::new("cmd")
        .args(["/C", "start", "", target])
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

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

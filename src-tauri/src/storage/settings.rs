// LuminaPane (c) 2026 Thor, MIT
//! User settings, stored as JSON in the app data folder and written atomically.
use std::{fs, path::PathBuf, sync::Mutex};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    /// Hide the native Windows taskbar while LuminaPane runs. Off by default.
    pub hide_taskbar: bool,
    /// "en", "nb", or empty to follow the system language.
    pub language: String,
    /// Glass tint preset: crystal, azure, violet, mint, smoked or rose.
    pub tint: String,
    /// False until the first-launch setup wizard has been finished.
    pub setup_done: bool,
    /// Glass tint strength, 0.1 to 0.8.
    pub glass_opacity: f32,
    /// Ids of the widgets shown in the dock.
    pub widgets: Vec<String>,
    /// City used by the weather widget.
    pub weather_city: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            hide_taskbar: false,
            language: String::new(),
            tint: "azure".to_string(),
            setup_done: false,
            glass_opacity: 0.34,
            widgets: vec!["apps".to_string(), "clock".to_string(), "system".to_string()],
            weather_city: String::new(),
        }
    }
}

pub struct SettingsStore {
    path: PathBuf,
    inner: Mutex<Settings>,
}

impl SettingsStore {
    pub fn load(app: &AppHandle) -> Result<Self, String> {
        let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let path = dir.join("settings.json");
        let settings = fs::read_to_string(&path)
            .ok()
            .and_then(|text| serde_json::from_str(&text).ok())
            .unwrap_or_default();
        Ok(Self { path, inner: Mutex::new(settings) })
    }

    pub fn get(&self) -> Settings {
        self.inner.lock().unwrap_or_else(|e| e.into_inner()).clone()
    }

    /// Applies `change`, saves the result and returns the new settings.
    pub fn update<F: FnOnce(&mut Settings)>(&self, change: F) -> Result<Settings, String> {
        let mut guard = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        change(&mut guard);
        let snapshot = guard.clone();
        let tmp = self.path.with_extension("json.tmp");
        let json = serde_json::to_vec_pretty(&snapshot).map_err(|e| e.to_string())?;
        fs::write(&tmp, json).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &self.path).map_err(|e| e.to_string())?;
        Ok(snapshot)
    }
}

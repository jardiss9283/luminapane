// LuminaPane (c) 2026 Thor, MIT
//! Window placement for the dock and the sign-in window.
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};
use std::sync::atomic::{AtomicBool, Ordering};

/// Whether the dock window is currently expanded for a menu, so `refresh` keeps its size.
static EXPANDED: AtomicBool = AtomicBool::new(false);

/// Logical (DPI-independent) sizes. The dock keeps a transparent margin of
/// at least 22px above and below the capsule so shadows are never clipped.
pub const DOCK_W: f64 = 1000.0;
pub const DOCK_H: f64 = 104.0;
pub const DOCK_EXPANDED_H: f64 = 560.0;
const EDGE_GAP: f64 = 6.0;

struct Area {
    left: i32,
    right: i32,
    bottom: i32,
}

/// Work area of the primary monitor in physical pixels (screen minus taskbar).
#[cfg(windows)]
fn os_work_area() -> Option<Area> {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::WindowsAndMessaging::{
        SystemParametersInfoW, SPI_GETWORKAREA, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS,
    };
    let mut rect = RECT::default();
    let ok = unsafe {
        SystemParametersInfoW(
            SPI_GETWORKAREA,
            0,
            Some(&mut rect as *mut RECT as *mut core::ffi::c_void),
            SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
        )
    };
    ok.ok().map(|_| Area {
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom,
    })
}

#[cfg(not(windows))]
fn os_work_area() -> Option<Area> {
    None
}

fn work_area(window: &WebviewWindow) -> Option<Area> {
    // With the native taskbar hidden, the dock may use the whole screen.
    if !crate::win32::taskbar::is_hidden() {
        if let Some(area) = os_work_area() {
            return Some(area);
        }
    }
    let monitor = window.primary_monitor().ok()??;
    let pos = monitor.position();
    let size = monitor.size();
    Some(Area {
        left: pos.x,
        right: pos.x + size.width as i32,
        bottom: pos.y + size.height as i32,
    })
}

/// Centers the dock above the taskbar. `expanded` makes room for the menu,
/// keeping the bottom edge fixed so the capsule never moves.
pub fn layout_dock(window: &WebviewWindow, expanded: bool) -> tauri::Result<()> {
    EXPANDED.store(expanded, Ordering::Relaxed);
    let scale = window.scale_factor()?;
    let Some(area) = work_area(window) else {
        return Ok(());
    };
    let avail_w = (area.right - area.left).max(1) as f64;
    let w = (DOCK_W * scale).min(avail_w);
    let h = (if expanded { DOCK_EXPANDED_H } else { DOCK_H }) * scale;
    let x = area.left as f64 + (avail_w - w) / 2.0;
    let y = area.bottom as f64 - h - EDGE_GAP * scale;
    window.set_size(PhysicalSize::new(w.round() as u32, h.round() as u32))?;
    window.set_position(PhysicalPosition::new(x.round() as i32, y.round() as i32))?;
    Ok(())
}

pub fn show_dock(app: &AppHandle) -> tauri::Result<()> {
    if let Some(login) = app.get_webview_window("login") {
        login.hide()?;
    }
    if let Some(dock) = app.get_webview_window("dock") {
        layout_dock(&dock, false)?;
        let shown = crate::win32::window_manager::prepare_overlay(&dock)
            .and_then(|_| crate::win32::window_manager::show_no_activate(&dock));
        if shown.is_err() {
            dock.show()?;
            dock.set_always_on_top(true)?;
        }
    }
    Ok(())
}

pub fn show_login(app: &AppHandle) -> tauri::Result<()> {
    if let Some(dock) = app.get_webview_window("dock") {
        dock.hide()?;
    }
    if let Some(login) = app.get_webview_window("login") {
        login.center()?;
        login.show()?;
        login.set_focus()?;
    }
    Ok(())
}

/// True while the welcome window still has work to do: signing in or the first-launch wizard.
pub fn welcome_pending(app: &AppHandle) -> bool {
    let setup_done = app
        .try_state::<crate::storage::settings::SettingsStore>()
        .map_or(true, |s| s.get().setup_done);
    crate::auth::state(app).needs_login || !setup_done
}

/// Shows whichever window fits the current state.
pub fn show_active(app: &AppHandle) -> tauri::Result<()> {
    if welcome_pending(app) {
        show_login(app)
    } else {
        show_dock(app)
    }
}

/// Re-positions the dock, for example after the taskbar was hidden or restored.
pub fn refresh(app: &AppHandle) {
    if let Some(dock) = app.get_webview_window("dock") {
        let _ = layout_dock(&dock, EXPANDED.load(Ordering::Relaxed));
    }
}

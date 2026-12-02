// LuminaPane (c) 2026 Thor, MIT
//! Raw Win32 helpers for the overlay windows.
//!
//! The dock is NOT given WS_EX_NOACTIVATE: it must be able to take focus when
//! clicked so its menu can close when focus moves away. It is shown without
//! activation, so appearing never steals focus from the app you are using.
use core::ffi::c_void;

use tauri::WebviewWindow;
use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{
    GetWindowLongPtrW, SetWindowLongPtrW, SetWindowPos, ShowWindow, GWL_EXSTYLE, HWND_TOPMOST,
    SWP_FRAMECHANGED, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SW_HIDE, SW_SHOWNOACTIVATE,
    WS_EX_LAYERED, WS_EX_TOOLWINDOW, WS_EX_TRANSPARENT,
};

/// Tauri may use a different `windows` crate version than we do, so go through the raw pointer.
fn raw_hwnd(window: &WebviewWindow) -> Result<HWND, String> {
    let handle = window.hwnd().map_err(|e| e.to_string())?;
    Ok(HWND(handle.0 as *mut c_void))
}

fn set_topmost(hwnd: HWND) -> Result<(), String> {
    unsafe {
        SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            0,
            0,
            0,
            SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_FRAMECHANGED,
        )
        .map_err(|e| e.to_string())
    }
}

/// Hides the window from Alt+Tab and keeps it above normal windows.
pub fn prepare_overlay(window: &WebviewWindow) -> Result<(), String> {
    let hwnd = raw_hwnd(window)?;
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        SetWindowLongPtrW(hwnd, GWL_EXSTYLE, style | WS_EX_TOOLWINDOW.0 as isize);
    }
    set_topmost(hwnd)
}

pub fn show_no_activate(window: &WebviewWindow) -> Result<(), String> {
    let hwnd = raw_hwnd(window)?;
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
    }
    set_topmost(hwnd)
}

pub fn hide_overlay(window: &WebviewWindow) -> Result<(), String> {
    let hwnd = raw_hwnd(window)?;
    unsafe {
        let _ = ShowWindow(hwnd, SW_HIDE);
    }
    Ok(())
}

/// Lets mouse clicks pass through the window to whatever is underneath.
pub fn set_click_through(window: &WebviewWindow, enabled: bool) -> Result<(), String> {
    let hwnd = raw_hwnd(window)?;
    let flags = (WS_EX_TRANSPARENT.0 | WS_EX_LAYERED.0) as isize;
    unsafe {
        let style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let next = if enabled { style | flags } else { style & !flags };
        SetWindowLongPtrW(hwnd, GWL_EXSTYLE, next);
    }
    Ok(())
}

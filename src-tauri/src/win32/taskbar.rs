// LuminaPane (c) 2026 Thor, MIT
//! Hide and restore the native Windows taskbar (primary and secondary monitors).
//! While hidden, a watchdog re-hides it if Explorer shows it again.
//! `restore_all` is called on exit, on panic and from the emergency hotkey.
use std::{
    sync::{
        atomic::{AtomicBool, Ordering},
        Once,
    },
    thread,
    time::Duration,
};

use windows::core::{w, PCWSTR};
use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{
    FindWindowExW, FindWindowW, IsWindowVisible, ShowWindow, SW_HIDE, SW_SHOWNA,
};

static HIDDEN: AtomicBool = AtomicBool::new(false);
static WATCHDOG: Once = Once::new();

fn taskbar_windows() -> Vec<HWND> {
    let mut found = Vec::new();
    unsafe {
        if let Ok(primary) = FindWindowW(w!("Shell_TrayWnd"), PCWSTR::null()) {
            if !primary.0.is_null() {
                found.push(primary);
            }
        }
        let mut previous = HWND::default();
        while let Ok(next) =
            FindWindowExW(HWND::default(), previous, w!("Shell_SecondaryTrayWnd"), PCWSTR::null())
        {
            if next.0.is_null() {
                break;
            }
            found.push(next);
            previous = next;
        }
    }
    found
}

fn apply(show: bool) {
    for hwnd in taskbar_windows() {
        unsafe {
            let _ = ShowWindow(hwnd, if show { SW_SHOWNA } else { SW_HIDE });
        }
    }
}

pub fn is_hidden() -> bool {
    HIDDEN.load(Ordering::SeqCst)
}

pub fn set_hidden(hidden: bool) {
    HIDDEN.store(hidden, Ordering::SeqCst);
    apply(!hidden);
    if hidden {
        start_watchdog();
    }
}

/// Always safe to call, even if the taskbar was never hidden.
pub fn restore_all() {
    set_hidden(false);
}

fn start_watchdog() {
    WATCHDOG.call_once(|| {
        thread::spawn(|| loop {
            thread::sleep(Duration::from_millis(1500));
            if !is_hidden() {
                continue;
            }
            for hwnd in taskbar_windows() {
                unsafe {
                    if IsWindowVisible(hwnd).as_bool() {
                        let _ = ShowWindow(hwnd, SW_HIDE);
                    }
                }
            }
        });
    });
}

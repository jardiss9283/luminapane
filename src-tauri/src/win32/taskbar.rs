// LuminaPane (c) 2026 Thor, MIT
//! Hide and restore the native Windows taskbar (primary and secondary monitors).
//! While hidden, a watchdog re-hides it if Explorer shows it again.
//!
//! All hide/show work is serialized by `GUARD`, and only windows whose state
//! actually needs to change are touched. That keeps the restore hotkey from
//! flickering the taskbar or racing the watchdog.
use std::{
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, Once,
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
static GUARD: Mutex<()> = Mutex::new(());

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

fn is_visible(hwnd: HWND) -> bool {
    unsafe { IsWindowVisible(hwnd).as_bool() }
}

fn show(hwnd: HWND) {
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNA);
    }
}

fn hide(hwnd: HWND) {
    unsafe {
        let _ = ShowWindow(hwnd, SW_HIDE);
    }
}

pub fn is_hidden() -> bool {
    HIDDEN.load(Ordering::SeqCst)
}

pub fn set_hidden(hidden: bool) {
    if !hidden {
        restore_all();
        return;
    }
    HIDDEN.store(true, Ordering::SeqCst);
    {
        let _guard = GUARD.lock().unwrap_or_else(|e| e.into_inner());
        for hwnd in taskbar_windows() {
            if is_visible(hwnd) {
                hide(hwnd);
            }
        }
    }
    start_watchdog();
}

/// Shows the taskbar again. Returns true if anything actually changed, so callers
/// can stay silent when the taskbar was already visible.
pub fn restore_all() -> bool {
    // Clear the flag first: a watchdog pass that starts after this sees `false`.
    let was_hidden = HIDDEN.swap(false, Ordering::SeqCst);
    let _guard = GUARD.lock().unwrap_or_else(|e| e.into_inner());
    let mut changed = was_hidden;
    for hwnd in taskbar_windows() {
        if !is_visible(hwnd) {
            show(hwnd);
            changed = true;
        }
    }
    changed
}

/// For the panic hook: never takes a lock, so it cannot deadlock.
pub fn emergency_restore() {
    HIDDEN.store(false, Ordering::SeqCst);
    for hwnd in taskbar_windows() {
        if !is_visible(hwnd) {
            show(hwnd);
        }
    }
}

fn start_watchdog() {
    WATCHDOG.call_once(|| {
        thread::spawn(|| loop {
            thread::sleep(Duration::from_millis(1500));
            let _guard = GUARD.lock().unwrap_or_else(|e| e.into_inner());
            if !is_hidden() {
                continue;
            }
            for hwnd in taskbar_windows() {
                if is_visible(hwnd) {
                    hide(hwnd);
                }
            }
        });
    });
}

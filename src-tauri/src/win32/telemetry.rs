// LuminaPane (c) 2026 Thor, MIT
//! CPU and memory load for the system widgets.
use std::sync::Mutex;

use serde::Serialize;
use windows::Win32::Foundation::FILETIME;
use windows::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
use windows::Win32::System::Threading::GetSystemTimes;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemStats {
    pub cpu_percent: f32,
    pub mem_percent: f32,
    pub mem_used_mb: u64,
    pub mem_total_mb: u64,
}

/// (idle, kernel, user) tick counts from the previous reading.
static LAST: Mutex<Option<(u64, u64, u64)>> = Mutex::new(None);

fn ticks(ft: FILETIME) -> u64 {
    ((ft.dwHighDateTime as u64) << 32) | ft.dwLowDateTime as u64
}

pub fn read() -> Result<SystemStats, String> {
    let (mut idle, mut kernel, mut user) = (FILETIME::default(), FILETIME::default(), FILETIME::default());
    unsafe {
        GetSystemTimes(Some(&mut idle), Some(&mut kernel), Some(&mut user)).map_err(|e| e.to_string())?;
    }
    let now = (ticks(idle), ticks(kernel), ticks(user));

    let mut last = LAST.lock().unwrap_or_else(|e| e.into_inner());
    // Kernel time already includes idle time, so busy = 1 - idle / (kernel + user).
    let cpu_percent = match *last {
        Some((idle0, kernel0, user0)) => {
            let idle_delta = now.0.saturating_sub(idle0) as f32;
            let total_delta = (now.1.saturating_sub(kernel0) + now.2.saturating_sub(user0)) as f32;
            if total_delta <= 0.0 {
                0.0
            } else {
                ((1.0 - idle_delta / total_delta) * 100.0).clamp(0.0, 100.0)
            }
        }
        None => 0.0,
    };
    *last = Some(now);

    let mut mem = MEMORYSTATUSEX {
        dwLength: std::mem::size_of::<MEMORYSTATUSEX>() as u32,
        ..Default::default()
    };
    unsafe { GlobalMemoryStatusEx(&mut mem).map_err(|e| e.to_string())? };
    let total_mb = mem.ullTotalPhys / (1024 * 1024);
    let free_mb = mem.ullAvailPhys / (1024 * 1024);

    Ok(SystemStats {
        cpu_percent,
        mem_percent: mem.dwMemoryLoad as f32,
        mem_used_mb: total_mb.saturating_sub(free_mb),
        mem_total_mb: total_mb,
    })
}

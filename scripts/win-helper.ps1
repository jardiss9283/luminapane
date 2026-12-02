# LuminaPane (c) 2026 Thor, MIT
# If the Windows taskbar is ever missing after LuminaPane closed unexpectedly:
#   powershell -ExecutionPolicy Bypass -File .\scripts\win-helper.ps1 -RestoreTaskbar
param([switch]$RestoreTaskbar)

Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class LuminaWin {
  [DllImport("user32.dll")] public static extern IntPtr FindWindow(string cls, string title);
  [DllImport("user32.dll")] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hwnd, int cmd);
}
"@

if ($RestoreTaskbar) {
  $SW_SHOWNA = 8
  $primary = [LuminaWin]::FindWindow("Shell_TrayWnd", $null)
  if ($primary -ne [IntPtr]::Zero) { [void][LuminaWin]::ShowWindow($primary, $SW_SHOWNA) }
  $prev = [IntPtr]::Zero
  while ($true) {
    $prev = [LuminaWin]::FindWindowEx([IntPtr]::Zero, $prev, "Shell_SecondaryTrayWnd", $null)
    if ($prev -eq [IntPtr]::Zero) { break }
    [void][LuminaWin]::ShowWindow($prev, $SW_SHOWNA)
  }
  Write-Host "Taskbar restored."
} else {
  Write-Host "Usage: win-helper.ps1 -RestoreTaskbar"
}

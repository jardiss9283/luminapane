// LuminaPane (c) 2026 Thor, MIT
fn main() {
    // The Google client ID and secret are baked in at build time; rebuild when they change.
    println!("cargo:rerun-if-env-changed=LUMINAPANE_GOOGLE_CLIENT_ID");
    println!("cargo:rerun-if-env-changed=LUMINAPANE_GOOGLE_CLIENT_SECRET");

    let windows = tauri_build::WindowsAttributes::new()
        .app_manifest(include_str!("windows-app-manifest.xml"));
    tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(windows))
        .expect("failed to run tauri-build");
}

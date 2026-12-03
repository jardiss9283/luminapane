// LuminaPane (c) 2026 Thor, MIT
//! Google sign-in using the OAuth 2.0 loopback + PKCE flow for desktop apps.
//! Only identity (name, email, picture) is read. Tokens are used once to fetch
//! the profile and are never written to disk.
use std::{collections::HashMap, fs, path::PathBuf, time::Duration};

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use rand::{distributions::Alphanumeric, Rng};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
    sync::Notify,
    time::timeout,
};
use url::Url;

const AUTH_URL: &str = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL: &str = "https://oauth2.googleapis.com/token";
const USERINFO_URL: &str = "https://openidconnect.googleapis.com/v1/userinfo";
const LOGIN_TIMEOUT: Duration = Duration::from_secs(180);

/// Wakes a sign-in that is waiting for the browser, so the user can cancel it.
static CANCEL: Notify = Notify::const_new();

#[derive(Serialize, Deserialize, Clone, Default)]
pub struct Profile {
    pub email: String,
    pub name: String,
    #[serde(default)]
    pub picture: Option<String>,
}

#[derive(Serialize, Deserialize, Default)]
struct Stored {
    profile: Option<Profile>,
    #[serde(default)]
    skipped: bool,
}

#[derive(Deserialize, Default)]
struct Config {
    google_client_id: Option<String>,
    google_client_secret: Option<String>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AuthState {
    pub signed_in: bool,
    pub skipped: bool,
    pub needs_login: bool,
    pub profile: Option<Profile>,
    pub google_configured: bool,
}

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map_err(|e| e.to_string())
}

fn blank(value: &Option<String>) -> bool {
    value.as_deref().map_or(true, |s| s.trim().is_empty())
}

/// `config.json` in the app data folder wins; build-time env vars are the fallback.
fn config(app: &AppHandle) -> Config {
    let mut cfg: Config = data_dir(app)
        .ok()
        .and_then(|d| fs::read_to_string(d.join("config.json")).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default();
    if blank(&cfg.google_client_id) {
        cfg.google_client_id = option_env!("LUMINAPANE_GOOGLE_CLIENT_ID").map(String::from);
    }
    if blank(&cfg.google_client_secret) {
        cfg.google_client_secret = option_env!("LUMINAPANE_GOOGLE_CLIENT_SECRET").map(String::from);
    }
    cfg
}

fn read_stored(app: &AppHandle) -> Stored {
    data_dir(app)
        .ok()
        .and_then(|d| fs::read_to_string(d.join("session.json")).ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn write_stored(app: &AppHandle, stored: &Stored) -> Result<(), String> {
    let dir = data_dir(app)?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let tmp = dir.join("session.json.tmp");
    let json = serde_json::to_vec_pretty(stored).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, dir.join("session.json")).map_err(|e| e.to_string())
}

pub fn state(app: &AppHandle) -> AuthState {
    let stored = read_stored(app);
    let signed_in = stored.profile.is_some();
    AuthState {
        signed_in,
        skipped: stored.skipped,
        needs_login: !signed_in && !stored.skipped,
        profile: stored.profile,
        google_configured: !blank(&config(app).google_client_id),
    }
}

/// Cancels a sign-in that is waiting for the browser.
pub fn cancel() {
    CANCEL.notify_waiters();
}

/// Lets a new user pick the name shown in the menu.
pub fn set_display_name(app: &AppHandle, name: &str) -> Result<Profile, String> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > 40 || name.chars().any(|c| c.is_control()) {
        return Err("The display name must be 1 to 40 characters.".to_string());
    }
    let mut stored = read_stored(app);
    let profile = stored.profile.as_mut().ok_or_else(|| "Sign in first.".to_string())?;
    profile.name = name.to_string();
    let updated = profile.clone();
    write_stored(app, &stored)?;
    Ok(updated)
}

fn describe_google_error(status: reqwest::StatusCode, body: &str) -> String {
    #[derive(Deserialize)]
    struct GoogleError {
        error: Option<String>,
        error_description: Option<String>,
    }
    match serde_json::from_str::<GoogleError>(body) {
        Ok(GoogleError { error: Some(code), error_description }) => {
            let hint = match code.as_str() {
                "invalid_client" => " Check the Google client ID and secret this build was made with.",
                "invalid_grant" => " The sign-in expired. Try again.",
                _ => "",
            };
            format!("Google sign-in failed: {}.{hint}", error_description.unwrap_or(code))
        }
        _ => format!("Google rejected the sign-in ({status})."),
    }
}

/// Saves the Google client ID (and secret) to config.json so sign-in can be tested without rebuilding.
pub fn save_google_config(app: &AppHandle, client_id: &str, client_secret: &str) -> Result<(), String> {
    let id = client_id.trim();
    let secret = client_secret.trim();
    if !id.ends_with(".apps.googleusercontent.com") || id.len() > 200 || id.chars().any(|c| c.is_whitespace()) {
        return Err("That does not look like a Google client ID. It ends with .apps.googleusercontent.com.".to_string());
    }
    if secret.len() > 200 || secret.chars().any(|c| c.is_whitespace()) {
        return Err("The client secret looks invalid.".to_string());
    }
    let dir = data_dir(app)?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let json = serde_json::json!({ "google_client_id": id, "google_client_secret": secret });
    let bytes = serde_json::to_vec_pretty(&json).map_err(|e| e.to_string())?;
    fs::write(dir.join("config.json"), bytes).map_err(|e| e.to_string())
}

pub fn skip(app: &AppHandle) -> Result<(), String> {
    write_stored(app, &Stored { profile: None, skipped: true })
}

pub fn sign_out(app: &AppHandle) -> Result<(), String> {
    write_stored(app, &Stored::default())
}

fn random_string(len: usize) -> String {
    rand::thread_rng()
        .sample_iter(&Alphanumeric)
        .take(len)
        .map(char::from)
        .collect()
}

pub async fn sign_in_google(app: &AppHandle) -> Result<Profile, String> {
    let cfg = config(app);
    let client_id = cfg
        .google_client_id
        .clone()
        .filter(|s| !s.trim().is_empty())
        .ok_or_else(|| {
            "Google sign-in is not set up in this build. Add google_client_id to config.json (see README)."
                .to_string()
        })?;

    let listener = TcpListener::bind("127.0.0.1:0").await.map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect = format!("http://127.0.0.1:{port}");

    let verifier = random_string(64);
    let state = random_string(32);
    let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));

    let auth_url = Url::parse_with_params(
        AUTH_URL,
        &[
            ("client_id", client_id.as_str()),
            ("redirect_uri", redirect.as_str()),
            ("response_type", "code"),
            ("scope", "openid email profile"),
            ("code_challenge", challenge.as_str()),
            ("code_challenge_method", "S256"),
            ("state", state.as_str()),
            ("prompt", "select_account"),
        ],
    )
    .map_err(|e| e.to_string())?;

    app.opener()
        .open_url(auth_url.as_str(), None::<&str>)
        .map_err(|e| e.to_string())?;

    let code = tokio::select! {
        result = timeout(LOGIN_TIMEOUT, wait_for_code(&listener, &state)) => {
            result.map_err(|_| "Sign-in timed out. Try again.".to_string())??
        }
        _ = CANCEL.notified() => return Err("Sign-in cancelled.".to_string()),
    };

    // Bring the app back to the front after the browser step.
    if let Some(login) = app.get_webview_window("login") {
        let _ = login.set_focus();
    }

    let client = reqwest::Client::new();
    let mut form: Vec<(&str, String)> = vec![
        ("client_id", client_id),
        ("code", code),
        ("code_verifier", verifier),
        ("grant_type", "authorization_code".to_string()),
        ("redirect_uri", redirect),
    ];
    if let Some(secret) = cfg.google_client_secret.filter(|s| !s.trim().is_empty()) {
        form.push(("client_secret", secret));
    }

    #[derive(Deserialize)]
    struct TokenResponse {
        access_token: String,
    }
    let resp = client
        .post(TOKEN_URL)
        .form(&form)
        .send()
        .await
        .map_err(|e| format!("Could not reach Google: {e}"))?;
    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(describe_google_error(status, &body));
    }
    let token: TokenResponse = resp.json().await.map_err(|e| e.to_string())?;

    #[derive(Deserialize)]
    struct UserInfo {
        email: String,
        #[serde(default)]
        email_verified: bool,
        #[serde(default)]
        name: String,
        picture: Option<String>,
    }
    let info: UserInfo = client
        .get(USERINFO_URL)
        .bearer_auth(&token.access_token)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    if !info.email_verified {
        return Err("This Google account's email address is not verified.".to_string());
    }

    let profile = Profile {
        name: if info.name.is_empty() { info.email.clone() } else { info.name },
        email: info.email,
        picture: info.picture,
    };
    write_stored(app, &Stored { profile: Some(profile.clone()), skipped: false })?;
    Ok(profile)
}

/// Accepts browser connections on the loopback port until Google's redirect arrives.
async fn wait_for_code(listener: &TcpListener, expected_state: &str) -> Result<String, String> {
    loop {
        let (mut stream, _) = listener.accept().await.map_err(|e| e.to_string())?;
        let mut buf = vec![0u8; 8192];
        let n = stream.read(&mut buf).await.map_err(|e| e.to_string())?;
        let request = String::from_utf8_lossy(&buf[..n]).into_owned();
        let path = request
            .lines()
            .next()
            .and_then(|line| line.split_whitespace().nth(1))
            .unwrap_or("/");
        let params: HashMap<String, String> = Url::parse(&format!("http://127.0.0.1{path}"))
            .map(|u| u.query_pairs().into_owned().collect())
            .unwrap_or_default();

        if let Some(err) = params.get("error") {
            respond(&mut stream, "400 Bad Request", PAGE_FAIL).await;
            return Err(format!("Google returned an error: {err}"));
        }
        match (params.get("code"), params.get("state")) {
            (Some(code), Some(st)) if st == expected_state => {
                respond(&mut stream, "200 OK", PAGE_OK).await;
                return Ok(code.clone());
            }
            (Some(_), _) => {
                respond(&mut stream, "400 Bad Request", PAGE_FAIL).await;
                return Err("The sign-in response did not match this request.".to_string());
            }
            // Favicon and other stray requests.
            _ => respond(&mut stream, "404 Not Found", "").await,
        }
    }
}

async fn respond(stream: &mut TcpStream, status: &str, body: &str) {
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes()).await;
    let _ = stream.shutdown().await;
}

const PAGE_OK: &str = "<!doctype html><meta charset=utf-8><title>LuminaPane</title><body style=\"font-family:Segoe UI,sans-serif;background:#131729;color:#f4f6ff;display:grid;place-items:center;height:100vh;margin:0\"><div><h2>You're signed in</h2><p>Return to LuminaPane. You can close this tab.</p></div>";
const PAGE_FAIL: &str = "<!doctype html><meta charset=utf-8><title>LuminaPane</title><body style=\"font-family:Segoe UI,sans-serif;background:#131729;color:#f4f6ff;display:grid;place-items:center;height:100vh;margin:0\"><div><h2>Sign-in did not finish</h2><p>Return to LuminaPane and try again.</p></div>";

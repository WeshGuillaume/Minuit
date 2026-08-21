// The Axis-2 usage GET runs here in native Rust, not in the webview: the
// Anthropic org blocks browser-origin (CORS) requests outright, and a native
// reqwest call carries no Origin header so it is not treated as one. The token
// is passed in from the JS credentials reader; nothing is persisted here.

mod config;
mod scan;
mod window;

#[derive(serde::Serialize)]
struct UsageProbe {
  ok: bool,
  status: u16,
  body: String,
}

#[tauri::command]
async fn fetch_usage(token: String) -> Result<UsageProbe, String> {
  let client = reqwest::Client::builder()
    .timeout(std::time::Duration::from_secs(5))
    .build()
    .map_err(|e| e.to_string())?;
  let res = client
    .get("https://api.anthropic.com/api/oauth/usage")
    .header("Authorization", format!("Bearer {token}"))
    .header("anthropic-beta", "oauth-2025-04-20")
    .header("User-Agent", "claude-code/2.1.81")
    .send()
    .await
    .map_err(|e| e.to_string())?;
  let status = res.status().as_u16();
  let body = res.text().await.unwrap_or_default();
  Ok(UsageProbe {
    ok: (200..300).contains(&status),
    status,
    body,
  })
}

// Axis-1's local scan. Discovering and parsing every transcript is too heavy to
// do across the JS bridge, so it runs natively; see `scan`. `spawn_blocking`
// keeps the fs + parse work off the async runtime so the UI stays responsive.
#[tauri::command]
async fn scan_events(
    root: String,
    cache_path: String,
    since_ms: i64,
) -> Result<Vec<scan::event::UsageEvent>, String> {
    tauri::async_runtime::spawn_blocking(move || scan::run(&root, &cache_path, since_ms))
        .await
        .map_err(|e| e.to_string())
}

// Installs the global-shortcut plugin (its handler toggles the window on every
// press) and binds the hotkey from config. An unparseable or absent shortcut
// simply leaves the app without a hotkey.
#[cfg(desktop)]
fn register_appear_shortcut(
  app: &tauri::AppHandle,
  cfg: &config::Config,
) -> Result<(), Box<dyn std::error::Error>> {
  use tauri_plugin_global_shortcut::{Builder, GlobalShortcutExt, Shortcut, ShortcutState};

  app.plugin(
    Builder::new()
      .with_handler(|app, _shortcut, event| {
        if event.state == ShortcutState::Pressed {
          window::toggle(app);
        }
      })
      .build(),
  )?;

  if let Some(spec) = &cfg.appear_shortcut {
    if let Ok(shortcut) = normalize_shortcut(spec).parse::<Shortcut>() {
      let _ = app.global_shortcut().register(shortcut);
    }
  }
  Ok(())
}

/// Config examples use `Cmd+…` (macOS). On Windows/Linux, treat Cmd/Command as Ctrl
/// so a copied config still binds.
#[cfg(desktop)]
fn normalize_shortcut(spec: &str) -> String {
  #[cfg(not(target_os = "macos"))]
  {
    spec.replace("Command+", "Ctrl+").replace("Cmd+", "Ctrl+")
  }
  #[cfg(target_os = "macos")]
  {
    spec.to_string()
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  #[allow(unused_mut)]
  let mut builder = tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_http::init())
    .plugin(tauri_plugin_shell::init());

  // Decorum repositions macOS traffic lights; do not load it on Windows or it
  // injects a foreign title bar onto the overlay panel.
  #[cfg(target_os = "macos")]
  {
    builder = builder.plugin(tauri_plugin_decorum::init());
  }

  builder
    .invoke_handler(tauri::generate_handler![
      fetch_usage,
      scan_events,
      config::get_config
    ])
    .setup(|app| {
      use tauri::Manager;
      let handle = app.handle();
      let cfg = config::load(handle);

      #[cfg(desktop)]
      {
        handle.plugin(tauri_plugin_updater::Builder::new().build())?;
        handle.plugin(tauri_plugin_process::init())?;
        register_appear_shortcut(handle, &cfg)?;
      }

      // Apply all runtime settings (size, always-on-top, Dock/Cmd+Tab presence,
      // traffic lights, Windows frameless chrome) from `~/.minuit/config.json`.
      let main = app.get_webview_window("main").unwrap();
      window::apply(handle, &main, &cfg);

      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

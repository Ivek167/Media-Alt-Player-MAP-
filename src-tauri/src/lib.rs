use tauri::window::Color;
use tauri::{LogicalPosition, LogicalSize, Manager};

#[tauri::command]
fn set_ui_overlay(app: tauri::AppHandle, full: bool) {
    if let (Some(win), Some(wv)) = (app.get_window("main"), app.get_webview("main")) {
        let _ = wv.set_background_color(Some(Color(0, 0, 0, 0)));
        if let Ok(phys_size) = win.inner_size() {
            let scale = win.scale_factor().unwrap_or(1.0);
            let w = phys_size.width as f64 / scale;
            let h = phys_size.height as f64 / scale;
            let bar_h = 115.0;
            if full || h <= bar_h {
                let _ = wv.set_position(LogicalPosition::new(0.0, 0.0));
                let _ = wv.set_size(LogicalSize::new(w, h));
            } else {
                let _ = wv.set_position(LogicalPosition::new(0.0, h - bar_h));
                let _ = wv.set_size(LogicalSize::new(w, bar_h));
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_libmpv::init())
        .setup(|app| {
            if let Some(wv) = app.get_webview("main") {
                let _ = wv.set_background_color(Some(Color(0, 0, 0, 0)));
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![set_ui_overlay])
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { .. } => {
                std::process::exit(0);
            }
            tauri::WindowEvent::Resized(_) => {
                let app = window.app_handle().clone();
                if let (Some(win), Some(wv)) = (app.get_window("main"), app.get_webview("main")) {
                    if let (Ok(phys_size), Ok(wv_size)) = (win.inner_size(), wv.size()) {
                        let scale = win.scale_factor().unwrap_or(1.0);
                        let w = phys_size.width as f64 / scale;
                        let h = phys_size.height as f64 / scale;
                        let cur_wv_h = wv_size.height as f64 / scale;
                        let bar_h = 115.0;
                        let is_full = cur_wv_h > bar_h + 20.0;
                        if is_full || h <= bar_h {
                            let _ = wv.set_position(LogicalPosition::new(0.0, 0.0));
                            let _ = wv.set_size(LogicalSize::new(w, h));
                        } else {
                            let _ = wv.set_position(LogicalPosition::new(0.0, h - bar_h));
                            let _ = wv.set_size(LogicalSize::new(w, bar_h));
                        }
                    }
                }
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

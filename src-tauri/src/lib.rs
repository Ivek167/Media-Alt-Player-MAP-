use base64::{engine::general_purpose::STANDARD, Engine as _};
use lofty::file::TaggedFileExt;
use lofty::probe::Probe;
use std::time::Duration;
use tauri::{Emitter, LogicalPosition, LogicalSize, Manager};

#[tauri::command]
fn get_album_art(path: String) -> Option<String> {
    let tagged_file = Probe::open(&path).ok()?.read().ok()?;
    let tag = tagged_file
        .primary_tag()
        .or_else(|| tagged_file.first_tag())?;
    let picture = tag.pictures().first()?;
    let mime = picture
        .mime_type()
        .map(|m| m.as_str())
        .unwrap_or("image/jpeg");
    let b64 = STANDARD.encode(picture.data());
    Some(format!("data:{};base64,{}", mime, b64))
}

#[tauri::command]
fn set_ui_overlay(app: tauri::AppHandle, full: bool, hidden: Option<bool>) {
    if let (Some(win), Some(wv)) = (app.get_window("main"), app.get_webview("main")) {
        if let Ok(phys_size) = win.inner_size() {
            let scale = win.scale_factor().unwrap_or(1.0);
            let w = phys_size.width as f64 / scale;
            let h = phys_size.height as f64 / scale;
            let bar_h = 115.0;
            let is_hidden = hidden.unwrap_or(false);

            if is_hidden && !full {
                let _ = wv.set_position(LogicalPosition::new(0.0, h));
                let _ = wv.set_size(LogicalSize::new(w, 1.0));
            } else if full || h <= bar_h {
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
        .invoke_handler(tauri::generate_handler![set_ui_overlay, get_album_art])
        .setup(|app| {
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                let mut last_pos: Option<(i32, i32)> = None;
                loop {
                    std::thread::sleep(Duration::from_millis(120));
                    if let Some(win) = handle.get_window("main") {
                        if let Ok(pos) = win.cursor_position() {
                            let cur = (pos.x as i32, pos.y as i32);
                            if let Some(prev) = last_pos {
                                if prev != cur {
                                    let _ = handle.emit("mouse-moved", ());
                                }
                            }
                            last_pos = Some(cur);
                        }
                    }
                }
            });
            Ok(())
        })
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

                        if cur_wv_h <= 5.0 {
                            let _ = wv.set_position(LogicalPosition::new(0.0, h));
                            let _ = wv.set_size(LogicalSize::new(w, 1.0));
                        } else if cur_wv_h > bar_h + 20.0 || h <= bar_h {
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

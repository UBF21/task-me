use tauri::{Emitter, Manager, WindowEvent};

mod commands;
mod db;

pub use commands::*;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:taskme.db", db::migrations())
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            commands::window::show_bubble,
            commands::window::toggle_bubble,
            commands::window::open_main_window,
            commands::files::save_attachment,
            commands::files::delete_attachment,
            commands::files::get_attachment_path,
            commands::export::export_json,
            commands::export::export_zip,
        ])
        .setup(|app| {
            let bubble = app.get_webview_window("bubble").unwrap();
            bubble
                .set_background_color(Some(tauri::utils::config::Color(0, 0, 0, 0)))
                .ok();

            let main = app.get_webview_window("main").unwrap();

            #[cfg(target_os = "macos")]
            {
                use tauri::TitleBarStyle;
                main.set_title_bar_style(TitleBarStyle::Overlay).unwrap();
            }

            // Main starts visible — hide bubble until main is closed
            bubble.hide().ok();

            // Intercept main window close: hide it and show the bubble instead
            let app_handle = app.handle().clone();
            main.on_window_event(move |event| {
                let show_bubble = |app: &tauri::AppHandle| {
                    if let Some(bubble_win) = app.get_webview_window("bubble") {
                        bubble_win.show().ok();
                        bubble_win.set_always_on_top(true).ok();
                        bubble_win.emit("bubble-appear", ()).ok();
                    }
                };
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    if let Some(main_win) = app_handle.get_webview_window("main") {
                        main_win.hide().ok();
                    }
                    show_bubble(&app_handle);
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

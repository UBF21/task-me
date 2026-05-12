use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

#[tauri::command]
pub fn show_bubble(app: AppHandle) {
    if let Some(bubble) = app.get_webview_window("bubble") {
        bubble.show().ok();
        bubble.set_always_on_top(true).ok();
        bubble.emit("bubble-appear", ()).ok();
    }
}

#[tauri::command]
pub fn toggle_bubble(app: AppHandle) {
    let bubble: WebviewWindow = app.get_webview_window("bubble").unwrap();
    if bubble.is_visible().unwrap_or(false) {
        bubble.hide().unwrap();
    } else {
        bubble.show().unwrap();
        bubble.set_always_on_top(true).unwrap();
    }
}

#[tauri::command]
pub fn open_main_window(app: AppHandle) {
    let main: WebviewWindow = app.get_webview_window("main").unwrap();
    main.show().unwrap();
    main.set_focus().unwrap();
    if let Some(bubble) = app.get_webview_window("bubble") {
        bubble.hide().ok();
    }
}

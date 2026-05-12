use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use base64::{engine::general_purpose, Engine};
use uuid::Uuid;

fn attachments_dir(app: &AppHandle) -> PathBuf {
    let data_dir = app.path().app_data_dir().expect("failed to get app data dir");
    let dir = data_dir.join("attachments");
    fs::create_dir_all(&dir).ok();
    dir
}

#[tauri::command]
pub fn save_attachment(
    app: AppHandle,
    task_id: String,
    filename: String,
    data: String,
) -> Result<String, String> {
    let dir = attachments_dir(&app).join(&task_id);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;

    let ext = filename
        .rsplit('.')
        .next()
        .unwrap_or("bin");
    let file_id = format!("{}.{}", Uuid::new_v4(), ext);
    let path = dir.join(&file_id);

    let bytes = general_purpose::STANDARD
        .decode(&data)
        .map_err(|e| e.to_string())?;

    fs::write(&path, bytes).map_err(|e| e.to_string())?;

    Ok(file_id)
}

#[tauri::command]
pub fn delete_attachment(
    app: AppHandle,
    task_id: String,
    file_id: String,
) -> Result<(), String> {
    let path = attachments_dir(&app).join(&task_id).join(&file_id);
    if path.exists() {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn get_attachment_path(
    app: AppHandle,
    task_id: String,
    file_id: String,
) -> Result<String, String> {
    let path = attachments_dir(&app).join(&task_id).join(&file_id);
    path.to_str()
        .map(|s| s.to_string())
        .ok_or_else(|| "Invalid path".to_string())
}

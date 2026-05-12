use std::fs;
use std::io::Write;
use std::path::PathBuf;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tauri::{AppHandle, Manager};
use zip::write::SimpleFileOptions;
use chrono::Utc;

#[derive(Serialize, Deserialize)]
pub struct ExportTask {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub status: String,
    pub priority: String,
    pub tags: Option<String>,
    pub pomodoro_count: i64,
    pub created_at: String,
    pub completed_at: Option<String>,
    pub attachments: Vec<Value>,
}

fn attachments_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .app_data_dir()
        .expect("failed to get app data dir")
        .join("attachments")
}

#[tauri::command]
pub fn export_json(app: AppHandle, tasks: Vec<Value>, output_path: String) -> Result<(), String> {
    let export = serde_json::json!({
        "version": "1.0",
        "exported_at": Utc::now().to_rfc3339(),
        "tasks": tasks
    });

    let json = serde_json::to_string_pretty(&export).map_err(|e| e.to_string())?;
    fs::write(&output_path, json).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn export_zip(app: AppHandle, tasks: Vec<Value>, output_path: String) -> Result<(), String> {
    let file = fs::File::create(&output_path).map_err(|e| e.to_string())?;
    let mut zip = zip::ZipWriter::new(file);
    let options = SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated);

    let att_dir = attachments_dir(&app);

    for task in &tasks {
        let id = task["id"].as_str().unwrap_or("unknown");
        let title = task["title"].as_str().unwrap_or("task");
        let safe_title: String = title
            .chars()
            .map(|c| if c.is_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
            .collect();

        let mut md = String::new();
        md.push_str(&format!("# {}\n\n", title));
        md.push_str(&format!("**Status:** {}\n", task["status"].as_str().unwrap_or("")));
        md.push_str(&format!("**Priority:** {}\n", task["priority"].as_str().unwrap_or("")));
        md.push_str(&format!("**Pomodoros:** {}\n", task["pomodoro_count"].as_i64().unwrap_or(0)));
        md.push_str(&format!("**Created:** {}\n\n", task["created_at"].as_str().unwrap_or("")));

        if let Some(desc) = task["description"].as_str() {
            if !desc.is_empty() {
                md.push_str("## Notes\n\n");
                md.push_str(desc);
                md.push('\n');
            }
        }

        if let Some(attachments) = task["attachments"].as_array() {
            if !attachments.is_empty() {
                md.push_str("\n## Attachments\n\n");
                for att in attachments {
                    if let Some(file_id) = att["file_id"].as_str() {
                        md.push_str(&format!("- ![attachment](attachments/{}/{})\n", id, file_id));
                    }
                }
            }
        }

        let zip_md_path = format!("tasks/{}-{}.md", safe_title, id);
        zip.start_file(&zip_md_path, options).map_err(|e| e.to_string())?;
        zip.write_all(md.as_bytes()).map_err(|e| e.to_string())?;

        let task_att_dir = att_dir.join(id);
        if task_att_dir.exists() {
            if let Ok(entries) = fs::read_dir(&task_att_dir) {
                for entry in entries.flatten() {
                    let path = entry.path();
                    if let Ok(bytes) = fs::read(&path) {
                        let fname = path.file_name().unwrap().to_string_lossy();
                        let zip_path = format!("attachments/{}/{}", id, fname);
                        zip.start_file(&zip_path, options).map_err(|e| e.to_string())?;
                        zip.write_all(&bytes).map_err(|e| e.to_string())?;
                    }
                }
            }
        }
    }

    let index_json = serde_json::json!({
        "version": "1.0",
        "exported_at": Utc::now().to_rfc3339(),
        "tasks": tasks
    });
    zip.start_file("taskme-export.json", options).map_err(|e| e.to_string())?;
    zip.write_all(
        serde_json::to_string_pretty(&index_json)
            .map_err(|e| e.to_string())?
            .as_bytes(),
    )
    .map_err(|e| e.to_string())?;

    zip.finish().map_err(|e| e.to_string())?;
    Ok(())
}

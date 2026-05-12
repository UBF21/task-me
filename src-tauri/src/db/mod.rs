use tauri_plugin_sql::{Migration, MigrationKind};

pub fn migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create_tasks_table",
            sql: r#"
                CREATE TABLE IF NOT EXISTS tasks (
                    id TEXT PRIMARY KEY NOT NULL,
                    title TEXT NOT NULL,
                    description TEXT,
                    status TEXT NOT NULL DEFAULT 'pending',
                    priority TEXT NOT NULL DEFAULT 'medium',
                    tags TEXT,
                    pomodoro_count INTEGER NOT NULL DEFAULT 0,
                    pomodoro_target INTEGER NOT NULL DEFAULT 4,
                    created_at TEXT NOT NULL,
                    completed_at TEXT,
                    position INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS attachments (
                    id TEXT PRIMARY KEY NOT NULL,
                    task_id TEXT NOT NULL,
                    file_id TEXT NOT NULL,
                    original_name TEXT NOT NULL,
                    mime_type TEXT NOT NULL,
                    size INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS pomodoro_sessions (
                    id TEXT PRIMARY KEY NOT NULL,
                    task_id TEXT,
                    started_at TEXT NOT NULL,
                    completed_at TEXT,
                    duration_minutes INTEGER NOT NULL DEFAULT 25,
                    was_completed INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
                );

                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY NOT NULL,
                    value TEXT NOT NULL
                );

                INSERT OR IGNORE INTO settings (key, value) VALUES
                    ('pomodoro_work_minutes', '25'),
                    ('pomodoro_short_break', '5'),
                    ('pomodoro_long_break', '15'),
                    ('pomodoro_cycles_before_long', '4'),
                    ('ai_provider', 'none'),
                    ('ai_api_key', ''),
                    ('ai_model', ''),
                    ('bubble_position_x', '20'),
                    ('bubble_position_y', '20'),
                    ('theme', 'dark');
            "#,
            kind: MigrationKind::Up,
        },
    ]
}

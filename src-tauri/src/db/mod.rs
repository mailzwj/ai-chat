use serde::{Deserialize, Serialize};
use sqlx::{SqlitePool, FromRow};
use chrono::Utc;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct Conversation {
    pub id: String,
    pub title: String,
    #[serde(with = "chrono::serde::ts_milliseconds_option")]
    pub created_at: Option<chrono::DateTime<Utc>>,
    #[serde(with = "chrono::serde::ts_milliseconds_option")]
    pub updated_at: Option<chrono::DateTime<Utc>>,
}

impl Conversation {
    pub fn to_api(&self) -> super::commands::Conversation {
        super::commands::Conversation {
            id: self.id.clone(),
            title: self.title.clone(),
            created_at: self.created_at.map(|t| t.to_rfc3339()).unwrap_or_default(),
            updated_at: self.updated_at.map(|t| t.to_rfc3339()).unwrap_or_default(),
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct Message {
    pub id: String,
    pub conversation_id: String,
    pub role: String,
    pub content: String,
    #[serde(with = "chrono::serde::ts_milliseconds_option")]
    pub created_at: Option<chrono::DateTime<Utc>>,
}

impl Message {
    pub fn to_api(&self) -> super::commands::Message {
        super::commands::Message {
            id: self.id.clone(),
            conversation_id: self.conversation_id.clone(),
            role: self.role.clone(),
            content: self.content.clone(),
            created_at: self.created_at.map(|t| t.to_rfc3339()).unwrap_or_default(),
        }
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct Attachment {
    pub id: String,
    pub message_id: String,
    pub attachment_type: String,
    pub data_url: String,
    pub mime_type: String,
    pub file_name: Option<String>,
    #[serde(with = "chrono::serde::ts_milliseconds_option")]
    pub created_at: Option<chrono::DateTime<Utc>>,
}

pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn new(db_path: &std::path::Path) -> Result<Self, String> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create parent dir {}: {}", parent.display(), e))?;
        }
        // Use file:// URI format for cross-platform compatibility
        let uri_path = url::Url::from_file_path(db_path)
            .map_err(|_| format!("Invalid database path: {}", db_path.display()))?;
        let conn_str = format!("{}?mode=rwc", uri_path.as_str());
        let pool = SqlitePool::connect(conn_str.as_str())
            .await
            .map_err(|e| e.to_string())?;
        Self::init_tables(&pool).await?;
        Ok(Self { pool })
    }

    async fn init_tables(pool: &SqlitePool) -> Result<(), String> {
        sqlx::query("CREATE TABLE IF NOT EXISTS conversations (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )").execute(pool).await.map_err(|e| e.to_string())?;

        sqlx::query("CREATE TABLE IF NOT EXISTS messages (
            id TEXT PRIMARY KEY,
            conversation_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
        )").execute(pool).await.map_err(|e| e.to_string())?;

        sqlx::query("CREATE TABLE IF NOT EXISTS attachments (
            id TEXT PRIMARY KEY,
            message_id TEXT NOT NULL,
            attachment_type TEXT NOT NULL,
            data_url TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            file_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE
        )").execute(pool).await.map_err(|e| e.to_string())?;

        sqlx::query("CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )").execute(pool).await.map_err(|e| e.to_string())?;

        Ok(())
    }

    pub async fn create_conversation(&self, title: &str) -> Result<Conversation, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();
        sqlx::query("INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)")
            .bind(&id).bind(title).bind(now).bind(now)
            .execute(&self.pool).await.map_err(|e| e.to_string())?;
        Ok(Conversation { id, title: title.to_string(), created_at: Some(now), updated_at: Some(now) })
    }

    pub async fn get_conversations(&self) -> Result<Vec<Conversation>, String> {
        sqlx::query_as("SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC")
            .fetch_all(&self.pool).await.map_err(|e| e.to_string())
    }

    pub async fn delete_conversation(&self, id: &str) -> Result<(), String> {
        sqlx::query("DELETE FROM conversations WHERE id = ?").bind(id)
            .execute(&self.pool).await.map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn create_message(&self, conversation_id: &str, role: &str, content: &str) -> Result<Message, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();
        sqlx::query("INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(&id).bind(conversation_id).bind(role).bind(content).bind(now)
            .execute(&self.pool).await.map_err(|e| e.to_string())?;
        sqlx::query("UPDATE conversations SET updated_at = ? WHERE id = ?").bind(now).bind(conversation_id)
            .execute(&self.pool).await.map_err(|e| e.to_string())?;
        Ok(Message { id: id.clone(), conversation_id: conversation_id.to_string(), role: role.to_string(), content: content.to_string(), created_at: Some(now) })
    }

    pub async fn get_messages(&self, conversation_id: &str) -> Result<Vec<Message>, String> {
        sqlx::query_as("SELECT id, conversation_id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC")
            .bind(conversation_id).fetch_all(&self.pool).await.map_err(|e| e.to_string())
    }

    pub async fn create_attachment(&self, message_id: &str, attachment_type: &str, data_url: &str, mime_type: &str, file_name: Option<&str>) -> Result<Attachment, String> {
        let id = Uuid::new_v4().to_string();
        let now = Utc::now();
        sqlx::query("INSERT INTO attachments (id, message_id, attachment_type, data_url, mime_type, file_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
            .bind(&id).bind(message_id).bind(attachment_type).bind(data_url).bind(mime_type).bind(file_name).bind(now)
            .execute(&self.pool).await.map_err(|e| e.to_string())?;
        Ok(Attachment { id, message_id: message_id.to_string(), attachment_type: attachment_type.to_string(), data_url: data_url.to_string(), mime_type: mime_type.to_string(), file_name: file_name.map(|s| s.to_string()), created_at: Some(now) })
    }

    pub async fn get_setting(&self, key: &str) -> Result<Option<String>, String> {
        sqlx::query_scalar("SELECT value FROM settings WHERE key = ?").bind(key)
            .fetch_optional(&self.pool).await.map_err(|e| e.to_string())
    }

    pub async fn save_setting(&self, key: &str, value: &str) -> Result<(), String> {
        sqlx::query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?")
            .bind(key).bind(value).bind(value).execute(&self.pool).await.map_err(|e| e.to_string())?;
        Ok(())
    }
}

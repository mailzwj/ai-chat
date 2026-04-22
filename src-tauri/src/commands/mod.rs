use serde::{Deserialize, Serialize};
use tauri::Manager;
use crate::db::Database;
use crate::api;

#[derive(Debug, Serialize, Deserialize)]
pub struct Conversation {
    pub id: String,
    pub title: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Message {
    pub id: String,
    pub conversation_id: String,
    pub role: String,
    pub content: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Attachment {
    pub id: String,
    pub message_id: String,
    pub attachment_type: String,
    pub data_url: String,
    pub mime_type: String,
    pub file_name: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SendMessageRequest {
    pub conversation_id: String,
    pub content: String,
    pub attachments: Vec<AttachmentRequest>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AttachmentRequest {
    pub attachment_type: String,
    pub data_url: String,
    pub mime_type: String,
    pub file_name: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Settings {
    pub api_endpoint: String,
    pub api_key: String,
    pub model_id: String,
}

fn get_db_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
    let app_data_dir = app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())?;

    let app_dir = app_data_dir.join("ai-chat-app");
    std::fs::create_dir_all(&app_dir)
        .map_err(|e| e.to_string())?;

    Ok(app_dir.join("data.db"))
}

pub async fn init_db_with_handle(app: &tauri::AppHandle) -> Result<String, String> {
    let db_path = get_db_path(app)?;
    Database::new(&db_path).await.map_err(|e| format!("Failed to init database: {}", e))?;
    Ok("Database initialized".to_string())
}

pub async fn get_conversations_with_handle(app: &tauri::AppHandle) -> Result<Vec<Conversation>, String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    let conversations = db.get_conversations().await?;
    Ok(conversations.into_iter().map(|c| c.to_api()).collect())
}

pub async fn create_conversation_with_handle(app: &tauri::AppHandle, title: String) -> Result<Conversation, String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    let conv = db.create_conversation(&title).await?;
    Ok(conv.to_api())
}

pub async fn delete_conversation_with_handle(app: &tauri::AppHandle, id: String) -> Result<(), String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    db.delete_conversation(&id).await
}

pub async fn get_messages_with_handle(app: &tauri::AppHandle, conversation_id: String) -> Result<Vec<Message>, String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    let messages = db.get_messages(&conversation_id).await?;
    Ok(messages.into_iter().map(|m| m.to_api()).collect())
}

pub async fn send_message_with_handle(app: &tauri::AppHandle, req: SendMessageRequest) -> Result<Message, String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;

    let history = db.get_messages(&req.conversation_id).await?;
    let history_pairs: Vec<(String, String)> = history
        .iter()
        .map(|m| (m.role.clone(), m.content.clone()))
        .collect();

    let user_msg = db.create_message(&req.conversation_id, "user", &req.content).await?;

    for att in &req.attachments {
        db.create_attachment(&user_msg.id, &att.attachment_type, &att.data_url, &att.mime_type, att.file_name.as_deref()).await?;
    }

    let endpoint = db.get_setting("api_endpoint").await?.unwrap_or("https://api.openai.com/v1".to_string());
    let key = db.get_setting("api_key").await?.unwrap_or_default();
    let model = db.get_setting("model_id").await?.unwrap_or_default();

    let settings = api::Settings { api_endpoint: endpoint, api_key: key, model_id: model };
    let response = api::call_api(&settings, &req.conversation_id, &req.content, history_pairs).await?;

    let msg = db.create_message(&req.conversation_id, "assistant", &response).await?;
    Ok(msg.to_api())
}

pub async fn get_settings_with_handle(app: &tauri::AppHandle) -> Result<Settings, String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    let endpoint = db.get_setting("api_endpoint").await?.unwrap_or("https://api.openai.com/v1".to_string());
    let key = db.get_setting("api_key").await?.unwrap_or_default();
    let model = db.get_setting("model_id").await?.unwrap_or_default();
    Ok(Settings { api_endpoint: endpoint, api_key: key, model_id: model })
}

pub async fn save_settings_with_handle(app: &tauri::AppHandle, settings: Settings) -> Result<(), String> {
    let db_path = get_db_path(app)?;
    let db = Database::new(&db_path).await?;
    db.save_setting("api_endpoint", &settings.api_endpoint).await?;
    db.save_setting("api_key", &settings.api_key).await?;
    db.save_setting("model_id", &settings.model_id).await?;
    Ok(())
}

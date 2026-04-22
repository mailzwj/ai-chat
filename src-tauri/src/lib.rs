mod db;
mod api;
mod commands;

use commands::*;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            init_db,
            get_conversations,
            create_conversation,
            delete_conversation,
            get_messages,
            send_message,
            get_settings,
            save_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

// Wrapper commands that pass AppHandle
#[tauri::command]
async fn init_db(app: tauri::AppHandle) -> Result<String, String> {
    commands::init_db_with_handle(&app).await
}

#[tauri::command]
async fn get_conversations(app: tauri::AppHandle) -> Result<Vec<commands::Conversation>, String> {
    commands::get_conversations_with_handle(&app).await
}

#[tauri::command]
async fn create_conversation(app: tauri::AppHandle, title: String) -> Result<commands::Conversation, String> {
    commands::create_conversation_with_handle(&app, title).await
}

#[tauri::command]
async fn delete_conversation(app: tauri::AppHandle, id: String) -> Result<(), String> {
    commands::delete_conversation_with_handle(&app, id).await
}

#[tauri::command]
async fn get_messages(app: tauri::AppHandle, conversation_id: String) -> Result<Vec<commands::Message>, String> {
    commands::get_messages_with_handle(&app, conversation_id).await
}

#[tauri::command]
async fn send_message(app: tauri::AppHandle, req: commands::SendMessageRequest) -> Result<commands::Message, String> {
    commands::send_message_with_handle(&app, req).await
}

#[tauri::command]
async fn get_settings(app: tauri::AppHandle) -> Result<commands::Settings, String> {
    commands::get_settings_with_handle(&app).await
}

#[tauri::command]
async fn save_settings(app: tauri::AppHandle, settings: commands::Settings) -> Result<(), String> {
    commands::save_settings_with_handle(&app, settings).await
}

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct Settings {
    pub api_endpoint: String,
    pub api_key: String,
    pub model_id: String,
}

pub async fn get_settings() -> Result<Settings, String> {
    // Settings are fetched through DB in commands
    Ok(Settings {
        api_endpoint: "https://api.openai.com/v1".to_string(),
        api_key: "".to_string(),
        model_id: "".to_string(),
    })
}

pub async fn call_api(
    settings: &Settings,
    conversation_id: &str,
    user_message: &str,
    history: Vec<(String, String)>,
) -> Result<String, String> {
    let client = reqwest::Client::new();

    let url = format!("{}/chat/completions", settings.api_endpoint.trim_end_matches('/'));

    let model = if settings.model_id.is_empty() {
        "gpt-4o"
    } else {
        &settings.model_id
    };

    let mut messages: Vec<serde_json::Value> = history
        .into_iter()
        .map(|(role, content)| serde_json::json!({"role": role, "content": content}))
        .collect();

    messages.push(serde_json::json!({"role": "user", "content": user_message}));

    let request = serde_json::json!({
        "model": model,
        "messages": messages,
        "temperature": 0.7
    });

    let response = client.post(&url)
        .header("Content-Type", "application/json")
        .header("Authorization", format!("Bearer {}", settings.api_key))
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_body = response.text().await.unwrap_or_default();
        return Err(format!("API error: {} - {}", status, error_body));
    }

    let json: serde_json::Value = response.json().await
        .map_err(|e| format!("Parse error: {}", e))?;

    let content = json.get("choices")
        .and_then(|c| c.as_array())
        .and_then(|c| c.get(0))
        .and_then(|c| c.get("message"))
        .and_then(|m| m.get("content"))
        .and_then(|c| c.as_str())
        .unwrap_or("No response");

    Ok(content.to_string())
}

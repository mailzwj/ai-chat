export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface Attachment {
  id: string;
  message_id: string;
  attachment_type: string;
  data_url: string;
  mime_type: string;
  file_name?: string;
  created_at: string;
}

export interface SendMessageRequest {
  conversation_id: string;
  content: string;
  attachments: AttachmentRequest[];
}

export interface AttachmentRequest {
  attachment_type: string;
  data_url: string;
  mime_type: string;
  file_name?: string;
}

export interface Settings {
  api_endpoint: string;
  api_key: string;
  model_id: string;
}

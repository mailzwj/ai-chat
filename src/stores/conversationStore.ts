import { create } from 'zustand';
import type { Conversation, Message, Settings } from '../types';

interface ConversationStore {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  settings: Settings;
  isLoading: boolean;
  error: string | null;
  showSettingsModal: boolean;

  // Actions
  
  // Actions
  fetchConversations: () => Promise<void>;
  createConversation: (title: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  selectConversation: (conversation: Conversation) => void;
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (content: string, attachments: any[]) => Promise<void>;
  getSettings: () => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
  setShowSettingsModal: (show: boolean) => void;
}

const invoke = async <T>(cmd: string, args?: any): Promise<T> => {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<T>(cmd, args);
  } catch (e) {
    console.error('Invoke error:', cmd, e);
    throw e;
  }
};

export const useConversationStore = create<ConversationStore>((set, get) => ({
  conversations: [],
  currentConversation: null,
  messages: [],
  settings: { api_endpoint: 'https://api.openai.com/v1', api_key: '', model_id: '' },
  isLoading: false,
  error: null,
  showSettingsModal: false,

  fetchConversations: async () => {
    try {
      await invoke('init_db');
      const conversations = await invoke<Conversation[]>('get_conversations');
      set({ conversations });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  createConversation: async (title: string) => {
    try {
      const conv = await invoke<Conversation>('create_conversation', { title });
      set((state) => ({ conversations: [conv, ...state.conversations] }));
      get().selectConversation(conv);
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  deleteConversation: async (id: string) => {
    try {
      await invoke('delete_conversation', { id });
      set((state) => ({
        conversations: state.conversations.filter((c) => c.id !== id),
        currentConversation: state.currentConversation?.id === id ? null : state.currentConversation,
        messages: []
      }));
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  selectConversation: (conversation: Conversation) => {
    set({ currentConversation: conversation });
    get().fetchMessages(conversation.id);
  },

  fetchMessages: async (conversationId: string) => {
    try {
      const messages = await invoke<Message[]>('get_messages', { conversationId });
      set({ messages });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  sendMessage: async (content: string, attachments: any[], onSent?: () => void) => {
    const currentConv = get().currentConversation;
    if (!currentConv) return;
    const tempId = `temp-${Date.now()}`;
    try {
      const userMessage: Message = {
        id: tempId,
        conversation_id: currentConv.id,
        role: 'user',
        content,
        created_at: new Date().toISOString()
      };
      set((state) => ({ messages: [...state.messages, userMessage], isLoading: true }));
      onSent?.();

      const req = {
        conversation_id: currentConv.id,
        content,
        attachments: attachments.map((a: any) => ({
          attachment_type: a.attachment_type || 'image',
          data_url: a.data_url,
          mime_type: a.mime_type,
          file_name: a.file_name
        }))
      };
      await invoke('send_message', { req });
      await get().fetchMessages(currentConv.id);
      await get().fetchConversations();
      set({ isLoading: false });
    } catch (e: any) {
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== tempId),
        isLoading: false,
        error: e.message
      }));
    }
  },

  getSettings: async () => {
    try {
      const settings = await invoke<Settings>('get_settings');
      set({ settings });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  saveSettings: async (settings: Settings) => {
    try {
      await invoke('save_settings', { settings });
      set({ settings, showSettingsModal: false });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  setShowSettingsModal: (show: boolean) => set({ showSettingsModal: show }),
}));

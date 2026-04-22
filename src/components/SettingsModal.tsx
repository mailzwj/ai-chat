import { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { useConversationStore } from '../stores/conversationStore';

type SettingsProps = {
  onClose: () => void;
};

function SettingsModal({ onClose }: SettingsProps) {
  const { settings, saveSettings } = useConversationStore();
  const [apiEndpoint, setApiEndpoint] = useState(settings.api_endpoint);
  const [apiKey, setApiKey] = useState(settings.api_key);
  const [modelId, setModelId] = useState(settings.model_id);

  useEffect(() => {
    setApiEndpoint(settings.api_endpoint);
    setApiKey(settings.api_key);
    setModelId(settings.model_id);
  }, [settings]);

  const handleSave = async () => {
    await saveSettings({ api_endpoint: apiEndpoint, api_key: apiKey, model_id: modelId });
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        className="bg-[hsl(var(--bg-secondary))] rounded-2xl w-full max-w-md overflow-hidden shadow-xl slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
          <h2 id="settings-title" className="font-semibold">设置</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[hsl(var(--bg-hover))] transition-colors"
            aria-label="关闭设置"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="api-endpoint">API 端点</label>
            <input
              id="api-endpoint"
              type="text"
              value={apiEndpoint}
              onChange={(e) => setApiEndpoint(e.target.value)}
              placeholder="https://api.openai.com/v1"
              className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/50 transition-all"
            />
            <p className="text-xs opacity-50 mt-1">支持遵循 OpenAI API 规范的任意大模型服务</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="api-key">API Key</label>
            <input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              autoComplete="off"
              className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/50 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="model-id">模型 ID</label>
            <input
              id="model-id"
              type="text"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              placeholder="gpt-4o"
              className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/50 transition-all"
            />
            <p className="text-xs opacity-50 mt-1">例如：gpt-4o、gpt-4-turbo、claude-3-5-sonnet-latest</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-4 py-3 border-t border-[hsl(var(--border))]">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-[hsl(var(--border))] font-medium hover:bg-[hsl(var(--bg-hover))] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[hsl(var(--primary))] text-white font-medium hover:opacity-90 flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <Save className="w-4 h-4" />
            保存
          </button>
        </div>
      </div>
    </div>
  );
}

export default SettingsModal;

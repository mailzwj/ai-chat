import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

type CreateConversationModalProps = {
  onClose: () => void;
  onCreate: (title: string) => void;
};

function CreateConversationModal({ onClose, onCreate }: CreateConversationModalProps) {
  const [title, setTitle] = useState('');

  useEffect(() => {
    const input = document.getElementById('conversation-title');
    input?.focus();
  }, []);

  const handleCreate = () => {
    onCreate(title.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-conversation-title"
    >
      <div
        className="bg-[hsl(var(--bg-secondary))] rounded-2xl w-full max-w-md overflow-hidden shadow-xl slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[hsl(var(--border))]">
          <h2 id="create-conversation-title" className="font-semibold">新建对话</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[hsl(var(--bg-hover))] transition-colors"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <label className="block text-sm font-medium mb-1.5" htmlFor="conversation-title">对话标题</label>
          <input
            id="conversation-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="请输入对话标题（可选）"
            className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/50 transition-all"
            autoFocus
          />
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
            onClick={handleCreate}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[hsl(var(--primary))] text-white font-medium hover:opacity-90 transition-all active:scale-95"
          >
            创建
          </button>
        </div>
      </div>
    </div>
  );
}

export default CreateConversationModal;

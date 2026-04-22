import { MessageSquare, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useConversationStore } from '../stores/conversationStore';
import ConfirmModal from './ConfirmModal';

interface ConversationListProps {
  onSelectConversation?: (conversation: any) => void;
}

function ConversationList({ onSelectConversation }: ConversationListProps) {
  const { conversations, currentConversation, selectConversation, deleteConversation } = useConversationStore();
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; convId: string | null }>({ isOpen: false, convId: null });

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return days + '天前';
    return date.toLocaleDateString('zh-CN');
  };

  const bgHover = 'bg-[hsl(var(--bg-hover))]';
  const hoverBg = 'hover:bg-[hsl(var(--bg-hover))]';

  return (
    <>
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      {conversations.length === 0 ? (
        <div className="p-8 text-center opacity-50">
          <MessageSquare className="w-12 h-12 mx-auto mb-2" />
          <p className="text-sm">暂无对话记录</p>
        </div>
      ) : (
        <div className="divide-y divide-[hsl(var(--border))]">
          {conversations.map((conv, index) => {
            const isActive = currentConversation?.id === conv.id;
            return (
              <div
                key={conv.id}
                className={`group flex items-center gap-3 p-3 cursor-pointer transition-colors ${isActive ? bgHover : hoverBg} fade-in`}
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => {
                  selectConversation(conv);
                  onSelectConversation?.(conv);
                }}
              >
                <MessageSquare className={`w-5 h-5 flex-shrink-0 transition-colors ${isActive ? 'opacity-100' : 'opacity-50'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{conv.title || '未命名对话'}</p>
                  <p className="text-xs opacity-50">{formatDate(conv.updated_at)}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteConfirm({ isOpen: true, convId: conv.id });
                  }}
                  className="p-1.5 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition-all"
                  aria-label="删除对话"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
    <ConfirmModal
      isOpen={deleteConfirm.isOpen}
      title="删除对话"
      description="确定要删除这个对话吗？此操作不可撤销。"
      confirmText="删除"
      cancelText="取消"
      onClose={() => setDeleteConfirm({ isOpen: false, convId: null })}
      onConfirm={() => deleteConversation(deleteConfirm.convId!)}
    />
    </>
  );
}

export default ConversationList;

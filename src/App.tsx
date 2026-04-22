import { useEffect, useState } from 'react';
import { useConversationStore } from './stores/conversationStore';
import ConversationList from './components/ConversationList';
import ConversationDetail from './components/ConversationDetail';
import SettingsModal from './components/SettingsModal';
import CreateConversationModal from './components/CreateConversationModal';
import { Settings, Plus, Sparkles } from 'lucide-react';

function App() {
  const {
    currentConversation,
    showSettingsModal,
    fetchConversations,
    createConversation,
    getSettings,
    setShowSettingsModal
  } = useConversationStore();

  const [isWide, setIsWide] = useState(window.innerWidth >= 768);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  useEffect(() => {
    fetchConversations();
    getSettings();

    const handleResize = () => setIsWide(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleCreateConversation = () => {
    setShowCreateModal(true);
  };

  const handleConfirmCreateConversation = async (title: string) => {
    await createConversation(title.trim() || '新对话');
    setShowCreateModal(false);
  };

  return (
    <div className="h-full flex flex-col bg-[hsl(var(--bg-primary))] text-[hsl(var(--text-primary))]">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h1 className="text-lg font-semibold">AI Chat</h1>
        </div>
        <div className="flex gap-1">
          {(!currentConversation || isWide) && (
            <button
              onClick={handleCreateConversation}
              className="p-2 rounded-lg hover:bg-[hsl(var(--bg-hover))] active:scale-95 transition-all"
              aria-label="创建新对话"
              title="创建新对话"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="p-2 rounded-lg hover:bg-[hsl(var(--bg-hover))] active:scale-95 transition-all"
            aria-label="打开设置"
            title="设置"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex">
        {/* Conversation List */}
        <div className={`${
          (!currentConversation || isWide || !showMobileDetail) ? 'flex' : 'hidden'
        } flex-col w-full md:w-80 bg-[hsl(var(--bg-secondary))] border-r border-[hsl(var(--border))] transition-all`}
        >
          <ConversationList onSelectConversation={() => !isWide && setShowMobileDetail(true)} />
        </div>

        {/* Conversation Detail */}
        <div className={`${
          (currentConversation && (isWide || showMobileDetail)) ? 'flex' : 'hidden'
        } flex-col flex-1 transition-all`}
        >
          {currentConversation ? (
            <ConversationDetail onBack={() => setShowMobileDetail(false)} />
          ) : (
            <EmptyState onCreate={handleCreateConversation} />
          )}
        </div>
      </main>

      {/* Settings Modal */}
      {showSettingsModal && (
        <SettingsModal onClose={() => setShowSettingsModal(false)} />
      )}

      {/* Create Conversation Modal */}
      {showCreateModal && (
        <CreateConversationModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleConfirmCreateConversation}
        />
      )}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center fade-in">
      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary))] opacity-90 flex items-center justify-center mb-4 shadow-lg">
        <Sparkles className="w-10 h-10 text-white" />
      </div>
      <h2 className="text-xl font-semibold mb-2">暂无对话</h2>
      <p className="text-sm opacity-60 mb-6 max-w-xs">
        创建一个新对话，开始与 AI 探索无限可能
      </p>
      <button
        onClick={onCreate}
        className="group px-6 py-3 bg-[hsl(var(--primary))] text-white rounded-xl font-medium hover:opacity-90 active:scale-95 transition-all flex items-center gap-2 shadow-lg hover:shadow-xl"
      >
        <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
        创建对话
      </button>
    </div>
  );
}

export default App;

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, Paperclip, X } from 'lucide-react';
import { useConversationStore } from '../stores/conversationStore';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { githubDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface LocalAttachment {
  id: string;
  attachment_type: string;
  data_url: string;
  mime_type: string;
  file_name?: string;
}

function ConversationDetail({ onBack }: { onBack?: () => void }) {
  const { currentConversation, messages, sendMessage, isLoading } = useConversationStore();
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [currentConversation?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        fileInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSend = async () => {
    if (!input.trim() && attachments.length === 0) return;
    await sendMessage(input.trim(), attachments, () => {
      setInput('');
      setAttachments([]);
    });
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      setAttachments((prev) => [...prev, {
        id: Date.now() + Math.random().toString(),
        attachment_type: file.type.startsWith('image/') ? 'image' : 'file',
        data_url: dataUrl,
        mime_type: file.type,
        file_name: file.name
      }]);
    }
    e.target.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Detail Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[hsl(var(--bg-secondary))] border-b border-[hsl(var(--border))]">
        <button
          onClick={onBack}
          className="md:hidden p-1.5 rounded-lg hover:bg-[hsl(var(--bg-hover))] transition-colors"
          aria-label="返回对话列表"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-sm font-medium truncate flex-1">{currentConversation?.title || '未命名对话'}</h2>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 opacity-50">
            <div className="w-12 h-12 rounded-full bg-[hsl(var(--bg-hover))] flex items-center justify-center">
              <Send className="w-6 h-6" />
            </div>
            <p className="text-sm">开始新的对话</p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <MessageBubble key={msg.id} message={msg} index={index} />
          ))
        )}
        {isLoading && (
          <div className="flex justify-start slide-up">
            <div className="bg-[hsl(var(--bg-secondary))] rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-current opacity-50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-current opacity-50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-current opacity-50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-[hsl(var(--bg-secondary))] border-t border-[hsl(var(--border))]">
        {/* Attachments Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 fade-in">
            {attachments.map((att) => (
              <div key={att.id} className="relative">
                {att.attachment_type === 'image' ? (
                  <img src={att.data_url} alt="Preview" className="w-20 h-20 object-cover rounded-lg" />
                ) : (
                  <div className="w-20 h-20 bg-[hsl(var(--bg-hover))] rounded-lg flex items-center justify-center">
                    <Paperclip className="w-6 h-6 opacity-50" />
                  </div>
                )}
                <button
                  onClick={() => removeAttachment(att.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                  aria-label="移除附件"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl hover:bg-[hsl(var(--bg-hover))] flex-shrink-0 transition-colors"
            aria-label="添加附件 (Ctrl+K)"
            title="添加附件 (Ctrl+K)"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleTextareaKeyDown}
            placeholder="输入消息... (Ctrl+Enter 发送)"
            rows={1}
            className="flex-1 bg-[hsl(var(--bg-primary))] rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/50 max-h-32"
            style={{ minHeight: '40px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() && attachments.length === 0}
            className="p-2.5 rounded-xl bg-[hsl(var(--primary))] text-white flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity active:scale-95"
            aria-label="发送消息"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message, index }: { message: any; index: number }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} slide-up`}
         style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
        isUser
          ? 'bg-[hsl(var(--user-bubble))] text-[hsl(var(--user-bubble-text))] rounded-br-sm'
          : 'bg-[hsl(var(--assistant-bubble))] text-[hsl(var(--assistant-bubble-text))] rounded-tl-sm'
      }`}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          className="text-sm leading-relaxed markdown-content"
          components={{
            code({ node, inline, className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '');
              return !inline && match ? (
                <SyntaxHighlighter
                  {...props}
                  children={String(children).replace(/\n$/, '')}
                  style={githubDark}
                  language={match[1]}
                  PreTag="div"
                  className="rounded-lg my-2"
                />
              ) : (
                <code className="px-1 py-0.5 bg-[hsl(var(--bg-hover))] rounded text-xs" {...props} children={children} />
              );
            },
            p({ children }) {
              return <p className="mb-2 last:mb-0">{children}</p>;
            },
            ul({ children }) {
              return <ul className="list-disc list-inside mb-2">{children}</ul>;
            },
            ol({ children }) {
              return <ol className="list-decimal list-inside mb-2">{children}</ol>;
            },
            blockquote({ children }) {
              return <blockquote className="border-l-2 border-[hsl(var(--border))] pl-3 italic opacity-70 my-2">{children}</blockquote>;
            },
            table({ children }) {
              return <div className="overflow-x-auto my-2"><table className="border-collapse w-full text-sm">{children}</table></div>;
            },
            th({ children }) {
              return <th className="border border-[hsl(var(--border))] px-2 py-1.5 bg-[hsl(var(--bg-hover))] font-medium">{children}</th>;
            },
            td({ children }) {
              return <td className="border border-[hsl(var(--border))] px-2 py-1.5">{children}</td>;
            },
          }}
        >
          {message.content}
        </ReactMarkdown>
        {message.attachments?.map((att: any, i: number) => (
          att.attachment_type === 'image' ? (
            <img key={i} src={att.data_url} alt="Attachment" className="message-image" />
          ) : (
            <div key={i} className="message-file">
              <Paperclip className="w-4 h-4" />
              <span className="text-sm">{att.file_name || '附件'}</span>
            </div>
          )
        ))}
      </div>
    </div>
  );
}

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default ConversationDetail;

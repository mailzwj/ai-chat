import { X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  confirmButtonColor?: string;
  onClose: () => void;
  onConfirm: () => void;
}

function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  confirmButtonColor = 'bg-red-500 hover:bg-red-600',
  onClose,
  onConfirm
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm fade-in" onClick={onClose} />
      <div className="relative bg-[hsl(var(--bg-secondary))] rounded-2xl shadow-2xl max-w-sm w-full p-6 fade-in scale-up">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-[hsl(var(--bg-hover))] transition-colors"
          aria-label="关闭"
        >
          <X className="w-4 h-4 opacity-50" />
        </button>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        {description && <p className="text-sm opacity-60 mb-6">{description}</p>}
        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-[hsl(var(--bg-hover))] transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-xl text-sm font-medium text-white transition-colors ${confirmButtonColor}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;

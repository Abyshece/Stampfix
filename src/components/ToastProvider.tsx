import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, Info, X } from 'lucide-react';
import { DrawCheck } from '../lib/motion';

type ToastKind = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  /** Playing its close animation; removed a moment later. */
  leaving?: boolean;
}

interface ToastAPI {
  show: (message: string, kind?: ToastKind) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastAPI | null>(null);

/**
 * Wraps the app. Renders a fixed top-right stack of toasts.
 *
 * Usage:
 *   const toast = useToast();
 *   await save();
 *   toast.success('Changes saved');
 *
 * Toasts auto-dismiss after 3s, are dismissable by click, and stack
 * vertically when multiple fire in quick succession.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, kind, message }]);
    // Auto-dismiss after 3 seconds.
    setTimeout(() => dismissRef.current(id), 3000);
  }, []);

  // Close: play the slide-out, then fold the gap so the stack closes up smoothly.
  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 420);
  }, []);
  const dismissRef = useRef(dismiss);

  const api: ToastAPI = {
    show,
    success: (m) => show(m, 'success'),
    error: (m) => show(m, 'error'),
    info: (m) => show(m, 'info'),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col pointer-events-none">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  // Springs in from above (an error also shakes); on close it slides out right and the gap folds away.
  const styles: Record<ToastKind, { bg: string; icon: React.ReactNode }> = {
    success: { bg: 'bg-blue-600 text-white',  icon: <DrawCheck size={18} /> },
    error:   { bg: 'bg-red-600 text-white',   icon: <AlertCircle className="w-4 h-4" /> },
    info:    { bg: 'bg-gray-800 text-white',  icon: <Info className="w-4 h-4" /> },
  };
  const s = styles[toast.kind];

  return (
    <div className={`mo-unroll on ${toast.leaving ? 'mo-toast-gone' : ''}`}>
      <div className="pb-2" style={{ overflow: 'visible', animation: 'none' }}>
        <div
          onClick={onDismiss}
          className={`mo-toast ${toast.leaving ? 'out' : ''} ${toast.kind === 'error' ? 'mo-toast-err' : ''} pointer-events-auto cursor-pointer ${s.bg} px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 min-w-[240px] max-w-sm`}
        >
          <div className="flex-shrink-0">{s.icon}</div>
          <div className="flex-1 text-sm font-medium">{toast.message}</div>
          <X className="w-3.5 h-3.5 opacity-60 flex-shrink-0" />
        </div>
      </div>
    </div>
  );
}

export function useToast(): ToastAPI {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Fail gracefully if used outside provider — log to console rather than crash.
    // Helps during incremental rollout.
    return {
      show: (m) => console.warn('[toast]', m),
      success: (m) => console.warn('[toast]', m),
      error: (m) => console.warn('[toast]', m),
      info: (m) => console.warn('[toast]', m),
    };
  }
  return ctx;
}

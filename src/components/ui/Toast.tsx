import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle, Warning, WarningCircle, X, XCircle } from '@phosphor-icons/react';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}

const toneClasses: Record<ToastTone, string> = {
  success: 'bg-success-soft border-success-border text-success',
  warning: 'bg-warning-soft border-warning-border text-warning',
  danger: 'bg-danger-soft border-danger-border text-danger',
  info: 'bg-sidebar border-text-secondary text-on-sidebar',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircle size={18} weight="fill" aria-hidden="true" className="shrink-0" />;
    case 'warning':
      return <Warning size={18} weight="fill" aria-hidden="true" className="shrink-0" />;
    case 'danger':
      return <XCircle size={18} weight="fill" aria-hidden="true" className="shrink-0" />;
    default:
      return <WarningCircle size={18} weight="regular" aria-hidden="true" className="shrink-0 text-accent-gold-border" />;
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      counterRef.current += 1;
      const id = counterRef.current;
      setItems((prev) => [...prev, { id, tone, message }]);
      window.setTimeout(() => dismiss(id), 3800);
    },
    [dismiss]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 end-4 z-[90] flex flex-col gap-sm max-w-[24rem] w-[calc(100vw-2rem)] pointer-events-none no-print"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={[
              'pointer-events-auto flex items-center gap-sm px-md py-3 rounded-sm border shadow-md',
              'transition-opacity duration-150 ease-out motion-reduce:transition-none',
              toneClasses[item.tone],
            ].join(' ')}
          >
            <ToastIcon tone={item.tone} />
            <p className="text-sm font-medium flex-1">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Close notification"
              className="p-1 rounded-sm opacity-75 hover:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
            >
              <X size={16} weight="regular" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

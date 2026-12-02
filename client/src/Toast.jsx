import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext({ show() {} });
export const useToast = () => useContext(ToastContext);

/** One toast at a time, with an optional action such as Undo. It leaves by itself. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const dismiss = useCallback(() => { clearTimeout(timer.current); setToast(null); }, []);
  const show = useCallback(({ text, actionLabel, onAction, ms = 8000 }) => {
    clearTimeout(timer.current);
    setToast({ text, actionLabel, onAction, id: Math.random() });
    timer.current = setTimeout(() => setToast(null), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}
      <div className="toast-zone" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.text}</span>
            {toast.actionLabel && (
              <button type="button" className="toast-action" onClick={() => { toast.onAction?.(); dismiss(); }}>{toast.actionLabel}</button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

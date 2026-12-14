import { useState } from 'react';
import { Link } from 'react-router';
import ToastContext from './ToastContext.js';

const TOAST_DURATION_MS = 6000;

// type decides the color. The icon and the words carry the meaning too, not only the color.
const TOAST_STYLES = {
  info: { icon: 'i', className: 'border-blue-200 bg-white', iconClass: 'bg-blue-600' },
  success: { icon: '✓', className: 'border-green-200 bg-white', iconClass: 'bg-green-600' },
  danger: { icon: '!', className: 'border-red-300 bg-red-50', iconClass: 'bg-red-600' },
};

let nextToastId = 1;

// Small pop-up messages in the bottom-right corner that disappear by themselves.
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = (toastId) => {
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== toastId));
  };

  // message: the text. type: 'info', 'success' or 'danger'. linkTo: optional page to open on click.
  const showToast = ({ message, type = 'info', linkTo = null }) => {
    const toast = { id: nextToastId, message, type, linkTo };
    nextToastId = nextToastId + 1;

    setToasts((currentToasts) => [...currentToasts, toast]);
    setTimeout(() => removeToast(toast.id), TOAST_DURATION_MS);
  };

  return (
    <ToastContext.Provider value={showToast}>
      {children}

      {/* role="status" makes screen readers announce new messages. */}
      <div role="status" className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type];
          return (
            <div key={toast.id} className={`flex items-start gap-3 rounded-lg border p-3 text-sm shadow-lg ${style.className}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${style.iconClass}`}>
                {style.icon}
              </span>
              <div className="min-w-0 flex-1 text-slate-800">
                {toast.linkTo ? (
                  <Link to={toast.linkTo} onClick={() => removeToast(toast.id)} className="hover:underline">
                    {toast.message}
                  </Link>
                ) : (
                  toast.message
                )}
              </div>
              <button type="button" aria-label="Dismiss" onClick={() => removeToast(toast.id)} className="text-slate-400 hover:text-slate-700">
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;

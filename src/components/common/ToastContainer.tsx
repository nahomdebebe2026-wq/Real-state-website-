import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';

export function ToastContainer() {
  const { toasts, dismissToast } = usePlatform();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-[#0D2B22] text-[#F8F5EE] border border-[#C89D46]/35 rounded-2xl px-4 py-3 shadow-xl flex items-start gap-3 text-xs"
          role="status"
        >
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />}
          {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-[#B65B3A] shrink-0 mt-0.5" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-[#C89D46] shrink-0 mt-0.5" />}
          <span className="flex-1 leading-relaxed">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-white/60 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

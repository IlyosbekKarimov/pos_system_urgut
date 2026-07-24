'use client';

import { useToastStore } from '@/store/toast.store';

const STYLE = {
  success: 'bg-emerald-600',
  error: 'bg-red-600',
  info: 'bg-slate-800',
};
const ICON = { success: '✅', error: '⚠️', info: 'ℹ️' };

export function Toaster() {
  const { toasts, remove } = useToastStore();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[100] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => remove(t.id)}
          className={`pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${STYLE[t.kind]}`}
        >
          <span>{ICON[t.kind]}</span>
          <span className="flex-1 text-left">{t.message}</span>
        </button>
      ))}
    </div>
  );
}

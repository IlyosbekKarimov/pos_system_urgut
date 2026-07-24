'use client';

import { useState } from 'react';
import { Skeleton } from '@/components/Skeleton';
import { useAuditLogs, useAuditTypes } from '@/hooks/useAudit';

const ACTION_LABEL: Record<string, { label: string; icon: string; color: string }> = {
  OPEN_ORDER: { label: 'Buyurtma ochildi', icon: '🟢', color: 'text-emerald-600' },
  CLOSE_ORDER: { label: 'Toʻlov', icon: '💰', color: 'text-blue-600' },
  CANCEL_ORDER: { label: 'Bekor qilindi', icon: '🔴', color: 'text-red-600' },
};

export default function AuditPage() {
  const [type, setType] = useState<string | undefined>(undefined);
  const { data, isLoading } = useAuditLogs(type);
  const { data: types } = useAuditTypes();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Audit jurnali</h1>
        <p className="text-sm text-slate-500">
          Kim, qachon, nima qildi — barchasi qayd etiladi
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setType(undefined)}
          className={`rounded-full px-3 py-1.5 text-sm ${
            !type ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
          }`}
        >
          Hammasi
        </button>
        {(types ?? []).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={`rounded-full px-3 py-1.5 text-sm ${
              type === t ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
            }`}
          >
            {ACTION_LABEL[t]?.label ?? t}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {(data?.items ?? []).map((log) => {
            const meta = ACTION_LABEL[log.actionType];
            return (
              <div key={log.id} className="flex items-start gap-3 p-3.5">
                <span className="text-lg">{meta?.icon ?? '📝'}</span>
                <div className="flex-1">
                  <div className="text-sm">{log.description}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {log.user?.name ?? 'Tizim'} ({log.user?.role ?? '—'}) ·{' '}
                    {new Date(log.createdAt).toLocaleString('uz')}
                  </div>
                </div>
                <span className={`text-xs font-medium ${meta?.color ?? 'text-slate-500'}`}>
                  {meta?.label ?? log.actionType}
                </span>
              </div>
            );
          })}
          {(data?.items ?? []).length === 0 && (
            <p className="p-6 text-center text-slate-400">Hozircha yozuvlar yoʻq.</p>
          )}
        </div>
      )}
    </div>
  );
}

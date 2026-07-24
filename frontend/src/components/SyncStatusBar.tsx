'use client';

import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { usePendingSync } from '@/hooks/usePendingSync';

/**
 * Thin banner that makes the offline/sync state visible to the cashier:
 * - red when offline,
 * - amber while queued changes are syncing,
 * - hidden when online and fully synced.
 */
export function SyncStatusBar() {
  const online = useOnlineStatus();
  const pending = usePendingSync();

  if (online && pending === 0) return null;

  const offline = !online;
  return (
    <div
      className={`w-full px-4 py-1.5 text-center text-sm font-medium text-white ${
        offline ? 'bg-red-600' : 'bg-amber-500'
      }`}
    >
      {offline
        ? `📴 Offline rejim — oʻzgarishlar saqlanmoqda${
            pending > 0 ? ` (${pending} ta navbatda)` : ''
          }`
        : `🔄 Sinxronlanmoqda… (${pending} ta amal)`}
    </div>
  );
}

'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { useEffect, useState } from 'react';
import { createQueryClient } from '@/lib/query/client';
import { createPersister } from '@/lib/query/persister';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());

  // Persistence is a client-only concern; wiring it in an effect keeps the
  // provider tree identical on server and client (no hydration mismatch).
  useEffect(() => {
    const persister = createPersister();
    if (!persister) return;

    const [unsubscribe, restorePromise] = persistQueryClient({
      queryClient,
      persister,
      maxAge: 1000 * 60 * 60 * 24, // 24h
      dehydrateOptions: {
        shouldDehydrateQuery: (q) => q.state.status === 'success',
      },
    });

    // After the cache (and any queued offline mutations) is restored,
    // flush the mutation queue and refresh data.
    void restorePromise.then(() => {
      void queryClient.resumePausedMutations().then(() => {
        void queryClient.invalidateQueries();
      });
    });

    return () => unsubscribe();
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

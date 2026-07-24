import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MenuItem, OrderItemInput } from '@/types';

export interface CartLine extends OrderItemInput {
  name: string;
  unitPrice: number;
}

interface CartState {
  tableId: string | null;
  lines: CartLine[];
  openTable: (tableId: string) => void;
  addItem: (item: MenuItem, isHalf?: boolean) => void;
  setQuantity: (menuItemId: string, isHalf: boolean, quantity: number) => void;
  removeItem: (menuItemId: string, isHalf: boolean) => void;
  clear: () => void;
  total: () => number;
}

const lineKey = (id: string, isHalf: boolean) => `${id}:${isHalf}`;

/**
 * Local draft cart for the currently-open table. Persisted so an in-progress
 * order survives a refresh / brief offline period before it is submitted.
 */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      tableId: null,
      lines: [],
      openTable: (tableId) =>
        set((s) => (s.tableId === tableId ? s : { tableId, lines: [] })),
      addItem: (item, isHalf = false) =>
        set((s) => {
          const key = lineKey(item.id, isHalf);
          const existing = s.lines.find(
            (l) => lineKey(l.menuItemId, !!l.isHalf) === key,
          );
          const unitPrice = Number(
            isHalf && item.halfPortionPrice ? item.halfPortionPrice : item.price,
          );
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                lineKey(l.menuItemId, !!l.isHalf) === key
                  ? { ...l, quantity: l.quantity + 1 }
                  : l,
              ),
            };
          }
          return {
            lines: [
              ...s.lines,
              {
                menuItemId: item.id,
                name: item.name,
                unitPrice,
                quantity: 1,
                isHalf,
              },
            ],
          };
        }),
      setQuantity: (menuItemId, isHalf, quantity) =>
        set((s) => ({
          lines: s.lines
            .map((l) =>
              lineKey(l.menuItemId, !!l.isHalf) === lineKey(menuItemId, isHalf)
                ? { ...l, quantity }
                : l,
            )
            .filter((l) => l.quantity > 0),
        })),
      removeItem: (menuItemId, isHalf) =>
        set((s) => ({
          lines: s.lines.filter(
            (l) =>
              lineKey(l.menuItemId, !!l.isHalf) !==
              lineKey(menuItemId, isHalf),
          ),
        })),
      clear: () => set({ lines: [] }),
      total: () =>
        get().lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    }),
    { name: 'pos-cart' },
  ),
);

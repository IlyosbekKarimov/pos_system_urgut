'use client';

import { money } from '@/lib/format';
import type { Order } from '@/types';

/**
 * Print-friendly receipt (80mm thermal). Rendered inside the order modal;
 * `@media print` rules (globals.css) hide everything except #receipt so the
 * browser's print dialog outputs just this — works with thermal & A4 printers.
 *
 * mode: 'bill' = pre-payment "Hisob"; 'receipt' = paid "Chek".
 */
export function Receipt({
  order,
  restaurantName,
  mode,
}: {
  order: Order;
  restaurantName: string;
  mode: 'bill' | 'receipt';
}) {
  const subtotal = Number(order.totalAmount);
  const discount = (subtotal * order.discountPercent) / 100;
  const service = ((subtotal - discount) * order.servicePercent) / 100;

  const PAY_LABEL: Record<string, string> = {
    CASH: 'Naqd',
    CARD: 'Karta',
    CLICK: 'Click',
    PAYME: 'Payme',
    DEBT: 'Nasiya',
  };

  return (
    <div id="receipt" className="mx-auto w-[80mm] bg-white p-3 font-mono text-[12px] leading-tight text-black">
      <div className="text-center">
        <div className="text-base font-bold uppercase">{restaurantName}</div>
        <div>{mode === 'bill' ? 'HISOB VARAQASI' : 'CHEK'}</div>
        <div>{new Date(order.paidAt ?? order.createdAt).toLocaleString('uz')}</div>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      <div className="flex justify-between">
        <span>Stol: {order.table?.tableNumber ?? '—'}</span>
        <span>Ofitsiant: {order.waiter?.name ?? '—'}</span>
      </div>

      <div className="my-2 border-t border-dashed border-black" />

      {/* Items */}
      <table className="w-full">
        <tbody>
          {order.items?.map((it) => {
            const qty = Number(it.quantity);
            const line = Number(it.priceAtOrder) * qty;
            return (
              <tr key={it.id}>
                <td className="align-top">
                  {it.menuItem?.name ?? 'Taom'}
                  {it.isHalf ? ' (½)' : ''}
                  <br />
                  <span className="text-[11px]">
                    {qty} × {money(it.priceAtOrder)}
                  </span>
                </td>
                <td className="text-right align-top">{money(line)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="my-2 border-t border-dashed border-black" />

      <div className="space-y-0.5">
        <Row label="Jami" value={money(subtotal)} />
        {order.discountPercent > 0 && (
          <Row label={`Chegirma ${order.discountPercent}%`} value={`-${money(discount)}`} />
        )}
        <Row label={`Xizmat ${order.servicePercent}%`} value={money(service)} />
        <div className="mt-1 flex justify-between text-sm font-bold">
          <span>JAMI TOʻLOV</span>
          <span>{money(order.finalAmount)}</span>
        </div>
        {mode === 'receipt' && order.paymentType && (
          <Row label="Toʻlov turi" value={PAY_LABEL[order.paymentType] ?? order.paymentType} />
        )}
      </div>

      <div className="my-2 border-t border-dashed border-black" />
      <div className="text-center">Rahmat! Yana tashrif buyuring 😊</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

// Validated palette (dataviz skill reference, light surface).
const SERIES = '#2a78d6';
const CATEGORICAL = ['#2a78d6', '#1baf7a', '#eda100', '#008300', '#4a3aa7'];
const INK_MUTED = '#898781';
const GRID = '#e1e0d9';

/** Compact so'm for axis ticks (35 000 → 35k). */
const compact = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}mln`
    : n >= 1000
      ? `${Math.round(n / 1000)}k`
      : `${n}`;

const axis = { fontSize: 11, fill: INK_MUTED };

function Box({ label }: { label: string }) {
  return (
    <div className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow">
      {label}
    </div>
  );
}

/** Revenue over time — single blue area (title names it, so no legend). */
export function RevenueArea({
  data,
}: {
  data: { date: string; revenue: number }[];
}) {
  const rows = data.map((d) => ({
    ...d,
    day: new Date(d.date).toLocaleDateString('uz', { weekday: 'short' }),
  }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={rows} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SERIES} stopOpacity={0.25} />
            <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" tick={axis} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compact} width={38} />
        <Tooltip
          cursor={{ stroke: SERIES, strokeWidth: 1 }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <Box label={`${compact(Number(payload[0].value))} soʻm`} />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={SERIES}
          strokeWidth={2}
          fill="url(#rev)"
          dot={{ r: 3, fill: SERIES }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Vertical bars for hourly sales. */
export function HourlyBars({
  data,
}: {
  data: { hour: number; revenue: number }[];
}) {
  const rows = data.map((d) => ({ ...d, h: `${d.hour}:00` }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="h" tick={axis} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={compact} width={38} />
        <Tooltip
          cursor={{ fill: 'rgba(42,120,214,0.08)' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <Box label={`${compact(Number(payload[0].value))} soʻm`} />
            ) : null
          }
        />
        <Bar dataKey="revenue" fill={SERIES} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/**
 * Horizontal bars. `categorical` colors each bar from the fixed order (payment
 * types); otherwise a single blue (magnitude ranking). Values labelled inline.
 */
export function HBars({
  data,
  categorical = false,
  unit = '',
}: {
  data: { label: string; value: number }[];
  categorical?: boolean;
  unit?: string;
}) {
  const height = Math.max(120, data.length * 40 + 20);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 44, left: 4, bottom: 4 }}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ fontSize: 12, fill: '#52514e' }}
          tickLine={false}
          axisLine={false}
          width={110}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
          {data.map((_, i) => (
            <Cell key={i} fill={categorical ? CATEGORICAL[i % CATEGORICAL.length] : SERIES} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            formatter={(v: number) => `${compact(v)}${unit}`}
            style={{ fontSize: 11, fill: INK_MUTED }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

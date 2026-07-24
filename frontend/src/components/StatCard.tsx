export function StatCard({
  label,
  value,
  icon,
  accent = 'bg-blue-50 text-blue-600',
}: {
  label: string;
  value: string | number;
  icon: string;
  accent?: string;
}) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`grid h-12 w-12 place-items-center rounded-xl text-xl ${accent}`}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold leading-tight">{value}</div>
        <div className="text-sm text-slate-500">{label}</div>
      </div>
    </div>
  );
}

const colorMap: Record<string, string> = {
  waiting: "bg-amber-100 text-amber-800",
  processing: "bg-blue-100 text-blue-800",
  done: "bg-emerald-100 text-emerald-800",
  "not started": "bg-slate-200 text-slate-700",
  stopped: "bg-rose-100 text-rose-800"
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const styles = colorMap[key] ?? "bg-violet-100 text-violet-800";
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${styles}`}>{status}</span>;
}

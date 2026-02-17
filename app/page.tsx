import { MissionControl } from "@/components/mission-control";

export default function HomePage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Mission Control Dashboard</h1>
        <p className="text-sm text-slate-600">Track activity, update status, and keep team communications attached to each task.</p>
      </header>
      <MissionControl />
    </div>
  );
}

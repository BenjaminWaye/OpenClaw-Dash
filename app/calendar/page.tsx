"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { StatusBadge } from "@/components/status-badge";

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export default function CalendarPage() {
  const now = useMemo(() => Date.now(), []);
  const tasks = useQuery("tasks:futureTasks" as any, { now }) ?? [];

  const weekDays = useMemo(() => {
    const start = startOfDay(new Date());
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, []);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Weekly Calendar</h1>
        <p className="text-sm text-slate-600">Upcoming scheduled tasks based on each task start date.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
        {weekDays.map((day) => {
          const dayStart = day.getTime();
          const dayEnd = addDays(day, 1).getTime();
          const dayTasks = tasks.filter((task: any) => task.startedAt >= dayStart && task.startedAt < dayEnd);

          return (
            <section key={day.toISOString()} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-2 border-b border-slate-100 pb-2">
                <h2 className="text-sm font-semibold text-slate-800">{day.toLocaleDateString(undefined, { weekday: "short" })}</h2>
                <div className="text-xs text-slate-500">{day.toLocaleDateString()}</div>
              </div>

              <div className="space-y-2">
                {dayTasks.length === 0 ? (
                  <p className="text-xs text-slate-400">No tasks</p>
                ) : (
                  dayTasks.map((task: any) => (
                    <article key={task._id} className="rounded-lg border border-slate-200 p-2">
                      <p className="text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">{new Date(task.startedAt).toLocaleTimeString()}</p>
                      <div className="mt-1">
                        <StatusBadge status={task.status} />
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

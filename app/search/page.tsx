"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { StatusBadge } from "@/components/status-badge";

export default function SearchPage() {
  const [term, setTerm] = useState("");
  const result = useQuery("search:globalSearch" as any, { term: term.trim() }) ?? {
    tasks: [],
    memories: [],
    indexedDocuments: [],
    activityLogs: []
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Global Search</h1>
        <p className="text-sm text-slate-600">
          Search tasks, communication history, memories, indexed workspace documents, and ingested activity logs.
        </p>
      </header>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          className="w-full"
          placeholder="Search term..."
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold">Tasks ({result.tasks.length})</h2>
          <div className="space-y-2">
            {result.tasks.map((task: any) => (
              <article key={task._id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{task.title}</h3>
                  <StatusBadge status={task.status} />
                </div>
                <p className="mt-1 text-sm text-slate-600">{task.summary || "No summary"}</p>
              </article>
            ))}
            {!term ? <p className="text-sm text-slate-400">Type to search.</p> : null}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold">Memories & Documents ({result.memories.length})</h2>
          <div className="space-y-2">
            {result.memories.map((memory: any) => (
              <article key={memory._id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{memory.title}</h3>
                  <span className="rounded-full bg-teal-100 px-2 py-1 text-xs font-semibold text-teal-800">
                    {memory.kind}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{memory.content}</p>
              </article>
            ))}
            {!term ? <p className="text-sm text-slate-400">Type to search.</p> : null}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold">Indexed Documents ({result.indexedDocuments.length})</h2>
          <div className="space-y-2">
            {result.indexedDocuments.map((doc: any) => (
              <article key={doc._id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{doc.path}</h3>
                  <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
                    {doc.kind}
                  </span>
                </div>
                <p className="mt-1 line-clamp-3 text-sm text-slate-600">{doc.content}</p>
                <p className="mt-1 text-xs text-slate-500">source: {doc.source}</p>
              </article>
            ))}
            {!term ? <p className="text-sm text-slate-400">Type to search.</p> : null}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold">Activity Logs ({result.activityLogs.length})</h2>
          <div className="space-y-2">
            {result.activityLogs.map((log: any) => (
              <article key={log._id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{log.message}</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold uppercase text-slate-700">
                    {log.level}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(log.createdAt).toLocaleString()} · source: {log.source}
                </p>
              </article>
            ))}
            {!term ? <p className="text-sm text-slate-400">Type to search.</p> : null}
          </div>
        </section>
      </div>
    </div>
  );
}

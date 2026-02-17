"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { StatusBadge } from "@/components/status-badge";

const defaultStatusOptions = ["waiting", "processing", "done", "not started", "stopped"];

type TaskFormState = {
  title: string;
  status: string;
  customStatus: string;
  statusReason: string;
  repo: string;
  startedAt: string;
  summary: string;
  plan: string;
};

const initialTaskForm: TaskFormState = {
  title: "",
  status: "waiting",
  customStatus: "",
  statusReason: "",
  repo: "",
  startedAt: "",
  summary: "",
  plan: ""
};

function toDateTimeLocal(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

function formatDate(ms: number) {
  return new Date(ms).toLocaleString();
}

export function MissionControl() {
  const tasks = useQuery("tasks:listTasks" as any) ?? [];
  const activityLogs = useQuery("indexing:listRecentActivityLogs" as any, { limit: 100 }) ?? [];
  const createTask = useMutation("tasks:createTask" as any);
  const updateTask = useMutation("tasks:updateTask" as any);
  const deleteTask = useMutation("tasks:deleteTask" as any);
  const appendCommunication = useMutation("tasks:appendCommunication" as any);

  const [form, setForm] = useState<TaskFormState>(initialTaskForm);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [messageBody, setMessageBody] = useState("");
  const [messageAuthor, setMessageAuthor] = useState("");

  const taskById = useMemo(
    () => new Map<string, any>(tasks.map((task: any) => [String(task._id), task])),
    [tasks]
  );

  async function handleCreateTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const status = form.status === "custom" ? form.customStatus.trim() : form.status;
    if (!form.title.trim() || !status) return;

    await createTask({
      title: form.title.trim(),
      status,
      statusReason: form.statusReason.trim() || undefined,
      repo: form.repo.trim() || undefined,
      startedAt: form.startedAt ? new Date(form.startedAt).getTime() : Date.now(),
      summary: form.summary.trim(),
      plan: form.plan.trim()
    });

    setForm(initialTaskForm);
  }

  async function handleUpdateTask(taskId: string, patch: Record<string, unknown>) {
    await updateTask({ taskId, ...patch });
  }

  async function handleDeleteTask(taskId: string) {
    await deleteTask({ taskId });
    if (selectedTaskId === taskId) {
      setSelectedTaskId(null);
    }
  }

  async function handleAppendMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedTaskId || !messageBody.trim()) return;
    await appendCommunication({
      taskId: selectedTaskId,
      body: messageBody.trim(),
      author: messageAuthor.trim() || undefined
    });
    setMessageBody("");
    setMessageAuthor("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1.4fr]">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Add Activity</h2>
        <form onSubmit={handleCreateTask} className="grid gap-3">
          <input
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Task title"
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
            >
              {defaultStatusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="custom">custom</option>
            </select>
            <input
              value={form.customStatus}
              onChange={(e) => setForm((prev) => ({ ...prev, customStatus: e.target.value }))}
              placeholder="Custom status"
              disabled={form.status !== "custom"}
            />
          </div>
          <input
            value={form.statusReason}
            onChange={(e) => setForm((prev) => ({ ...prev, statusReason: e.target.value }))}
            placeholder="Status reason"
          />
          <input
            value={form.repo}
            onChange={(e) => setForm((prev) => ({ ...prev, repo: e.target.value }))}
            placeholder="Repo (optional)"
          />
          <label className="text-sm text-slate-600">
            Started at
            <input
              className="mt-1 w-full"
              type="datetime-local"
              value={form.startedAt}
              onChange={(e) => setForm((prev) => ({ ...prev, startedAt: e.target.value }))}
            />
          </label>
          <textarea
            value={form.summary}
            onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
            placeholder="Summary"
            rows={3}
          />
          <textarea
            value={form.plan}
            onChange={(e) => setForm((prev) => ({ ...prev, plan: e.target.value }))}
            placeholder="Plan"
            rows={3}
          />
          <button className="bg-teal-700 text-white hover:bg-teal-800" type="submit">
            Create Task
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Activity Feed</h2>
        <div className="space-y-3">
          {tasks.map((task: any) => (
            <article
              key={task._id}
              className={`rounded-xl border bg-white p-4 shadow-sm transition ${
                selectedTaskId === task._id ? "border-teal-600" : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  className="p-0 text-left text-base font-semibold text-slate-900"
                  onClick={() => setSelectedTaskId(task._id)}
                  type="button"
                >
                  {task.title}
                </button>
                <StatusBadge status={task.status} />
              </div>
              <p className="mt-2 text-sm text-slate-700">{task.summary || "No summary yet."}</p>
              <div className="mt-2 text-xs text-slate-500">
                <div>Started: {formatDate(task.startedAt)}</div>
                <div>Updated: {formatDate(task.updatedAt)}</div>
                {task.repo ? <div>Repo: {task.repo}</div> : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <select
                  value={task.status}
                  onChange={(e) =>
                    handleUpdateTask(task._id, {
                      status: e.target.value
                    })
                  }
                >
                  {[...defaultStatusOptions, "custom"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleDeleteTask(task._id)}
                  className="bg-rose-100 text-rose-700 hover:bg-rose-200"
                >
                  Delete
                </button>
              </div>
              {selectedTaskId === task._id ? (
                <div className="mt-4 grid gap-3 border-t border-slate-200 pt-3">
                  <input
                    defaultValue={task.title}
                    onBlur={(e) => {
                      const next = e.target.value.trim();
                      if (next && next !== task.title) {
                        handleUpdateTask(task._id, { title: next });
                      }
                    }}
                    placeholder="Update title"
                  />
                  <textarea
                    defaultValue={task.plan}
                    onBlur={(e) => {
                      if (e.target.value !== task.plan) {
                        handleUpdateTask(task._id, { plan: e.target.value });
                      }
                    }}
                    rows={3}
                    placeholder="Update plan"
                  />
                  <input
                    type="datetime-local"
                    defaultValue={toDateTimeLocal(task.startedAt)}
                    onBlur={(e) => {
                      if (!e.target.value) return;
                      handleUpdateTask(task._id, {
                        startedAt: new Date(e.target.value).getTime()
                      });
                    }}
                  />
                  <div>
                    <h3 className="text-sm font-semibold">Communication History</h3>
                    <div className="mt-2 max-h-48 space-y-2 overflow-auto rounded-md border border-slate-200 p-2">
                      {task.messages.length === 0 ? (
                        <p className="text-sm text-slate-500">No messages yet.</p>
                      ) : (
                        task.messages.map((message: any, index: number) => (
                          <div key={`${message.createdAt}-${index}`} className="rounded-md bg-slate-50 p-2 text-sm">
                            <div className="font-medium text-slate-700">
                              {message.author || "System"} · {formatDate(message.createdAt)}
                            </div>
                            <p className="text-slate-800">{message.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <form className="mt-2 grid gap-2" onSubmit={handleAppendMessage}>
                      <input
                        placeholder="Author"
                        value={messageAuthor}
                        onChange={(e) => setMessageAuthor(e.target.value)}
                      />
                      <textarea
                        placeholder="Append communication"
                        rows={2}
                        value={messageBody}
                        onChange={(e) => setMessageBody(e.target.value)}
                      />
                      <button className="bg-slate-900 text-white hover:bg-slate-700" type="submit">
                        Add Message
                      </button>
                    </form>
                  </div>
                </div>
              ) : null}
            </article>
          ))}
          {tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No tasks yet. Add your first mission item.
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">OpenClaw Activity Logs</h3>
          <div className="mt-3 space-y-2">
            {activityLogs.map((log: any) => {
              const relatedTask = log.relatedTaskId ? taskById.get(String(log.relatedTaskId)) : null;
              return (
                <article key={log._id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-slate-900">{log.message}</div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold uppercase text-slate-700">
                      {log.level}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {formatDate(log.createdAt)} · source: {log.source}
                  </div>
                  {relatedTask ? (
                    <button
                      type="button"
                      className="mt-2 rounded-md border border-teal-300 px-2 py-1 text-xs text-teal-800 hover:bg-teal-50"
                      onClick={() => setSelectedTaskId(String(relatedTask._id))}
                    >
                      View linked task: {relatedTask.title}
                    </button>
                  ) : null}
                </article>
              );
            })}
            {activityLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No logs ingested yet.</p>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

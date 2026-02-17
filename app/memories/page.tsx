"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";

export default function MemoriesPage() {
  const memories = useQuery("memories:listMemories" as any) ?? [];
  const createMemory = useMutation("memories:createMemory" as any);
  const updateMemory = useMutation("memories:updateMemory" as any);
  const deleteMemory = useMutation("memories:deleteMemory" as any);

  const [kind, setKind] = useState<"memory" | "document">("memory");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    await createMemory({
      kind,
      title: title.trim(),
      content: content.trim(),
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean)
    });

    setTitle("");
    setContent("");
    setTags("");
    setKind("memory");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h1 className="mb-3 text-xl font-bold">Add Memory / Document</h1>
        <form onSubmit={onSubmit} className="grid gap-3">
          <select value={kind} onChange={(e) => setKind(e.target.value as "memory" | "document")}>
            <option value="memory">memory</option>
            <option value="document">document</option>
          </select>
          <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <textarea
            placeholder="Content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            required
          />
          <input placeholder="Tags (comma separated)" value={tags} onChange={(e) => setTags(e.target.value)} />
          <button className="bg-teal-700 text-white hover:bg-teal-800" type="submit">
            Save Entry
          </button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Stored Memories/Documents</h2>
        {memories.map((memory: any) => (
          <article key={memory._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="rounded-full bg-teal-100 px-2 py-1 text-xs font-semibold text-teal-700">{memory.kind}</span>
              <button
                className="bg-rose-100 text-rose-700 hover:bg-rose-200"
                type="button"
                onClick={() => deleteMemory({ memoryId: memory._id })}
              >
                Delete
              </button>
            </div>
            <input
              defaultValue={memory.title}
              onBlur={(e) => {
                if (e.target.value !== memory.title) {
                  updateMemory({ memoryId: memory._id, title: e.target.value });
                }
              }}
            />
            <textarea
              className="mt-2 w-full"
              defaultValue={memory.content}
              rows={4}
              onBlur={(e) => {
                if (e.target.value !== memory.content) {
                  updateMemory({ memoryId: memory._id, content: e.target.value });
                }
              }}
            />
            <input
              className="mt-2"
              defaultValue={memory.tags.join(", ")}
              onBlur={(e) => {
                updateMemory({
                  memoryId: memory._id,
                  tags: e.target.value
                    .split(",")
                    .map((tag: string) => tag.trim())
                    .filter(Boolean)
                });
              }}
            />
          </article>
        ))}
      </section>
    </div>
  );
}

import { query } from "./_generated/server";
import { v } from "convex/values";

function includesIgnoreCase(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle);
}

export const globalSearch = query({
  args: {
    term: v.string()
  },
  handler: async (ctx, args) => {
    const term = args.term.trim().toLowerCase();
    if (!term) {
      return { tasks: [], memories: [], indexedDocuments: [], activityLogs: [] };
    }

    const [tasks, memories, indexedDocuments, activityLogs] = await Promise.all([
      ctx.db.query("tasks").collect(),
      ctx.db.query("memories").collect(),
      ctx.db.query("indexed_documents").collect(),
      ctx.db.query("activity_logs").collect()
    ]);

    const matchedTasks = tasks
      .filter((task) => {
        const pool = [
          task.title,
          task.status,
          task.statusReason ?? "",
          task.repo ?? "",
          task.summary,
          task.plan,
          task.messages.map((m) => m.body).join("\n")
        ].join("\n");
        return includesIgnoreCase(pool, term);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const matchedMemories = memories
      .filter((memory) => {
        const pool = [memory.title, memory.content, memory.tags.join(" "), memory.kind].join("\n");
        return includesIgnoreCase(pool, term);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const matchedIndexedDocuments = indexedDocuments
      .filter((doc) => {
        const pool = [doc.path, doc.content, doc.kind, doc.source].join("\n");
        return includesIgnoreCase(pool, term);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const matchedActivityLogs = activityLogs
      .filter((log) => {
        const pool = [log.source, log.level, log.message].join("\n");
        return includesIgnoreCase(pool, term);
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    return {
      tasks: matchedTasks,
      memories: matchedMemories,
      indexedDocuments: matchedIndexedDocuments,
      activityLogs: matchedActivityLogs
    };
  }
});

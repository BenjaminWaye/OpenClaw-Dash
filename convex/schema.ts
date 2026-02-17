import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  tasks: defineTable({
    title: v.string(),
    status: v.string(),
    statusReason: v.optional(v.string()),
    repo: v.optional(v.string()),
    startedAt: v.number(),
    updatedAt: v.number(),
    summary: v.string(),
    plan: v.string(),
    messages: v.array(
      v.object({
        body: v.string(),
        author: v.optional(v.string()),
        createdAt: v.number()
      })
    )
  })
    .index("by_updatedAt", ["updatedAt"])
    .index("by_startedAt", ["startedAt"]),
  memories: defineTable({
    kind: v.union(v.literal("memory"), v.literal("document")),
    title: v.string(),
    content: v.string(),
    tags: v.array(v.string()),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_updatedAt", ["updatedAt"]),
  indexed_documents: defineTable({
    path: v.string(),
    content: v.string(),
    updatedAt: v.number(),
    kind: v.string(),
    source: v.string()
  })
    .index("by_updatedAt", ["updatedAt"])
    .index("by_source_path", ["source", "path"]),
  activity_logs: defineTable({
    source: v.string(),
    message: v.string(),
    level: v.string(),
    createdAt: v.number(),
    relatedTaskId: v.optional(v.id("tasks"))
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_relatedTaskId", ["relatedTaskId"])
    .index("by_source_createdAt", ["source", "createdAt"])
});

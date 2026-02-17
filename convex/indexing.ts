import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const upsertIndexedDocument = mutation({
  args: {
    path: v.string(),
    content: v.string(),
    updatedAt: v.number(),
    kind: v.string(),
    source: v.string()
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("indexed_documents")
      .withIndex("by_source_path", (q) => q.eq("source", args.source).eq("path", args.path))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        content: args.content,
        updatedAt: args.updatedAt,
        kind: args.kind,
        source: args.source
      });
      return existing._id;
    }

    return await ctx.db.insert("indexed_documents", {
      path: args.path,
      content: args.content,
      updatedAt: args.updatedAt,
      kind: args.kind,
      source: args.source
    });
  }
});

export const ingestActivityLog = mutation({
  args: {
    source: v.string(),
    message: v.string(),
    level: v.string(),
    createdAt: v.number(),
    relatedTaskId: v.optional(v.id("tasks"))
  },
  handler: async (ctx, args) => {
    const candidates = await ctx.db
      .query("activity_logs")
      .withIndex("by_source_createdAt", (q) => q.eq("source", args.source).eq("createdAt", args.createdAt))
      .collect();

    const duplicate = candidates.find(
      (log) => log.message === args.message && log.level === args.level && log.relatedTaskId === args.relatedTaskId
    );

    if (duplicate) {
      return duplicate._id;
    }

    return await ctx.db.insert("activity_logs", {
      source: args.source,
      message: args.message,
      level: args.level,
      createdAt: args.createdAt,
      relatedTaskId: args.relatedTaskId
    });
  }
});

export const listRecentActivityLogs = query({
  args: {
    limit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(args.limit ?? 100, 500));
    return await ctx.db.query("activity_logs").withIndex("by_createdAt").order("desc").take(limit);
  }
});

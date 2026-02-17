import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listMemories = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("memories").withIndex("by_updatedAt").order("desc").collect();
  }
});

export const createMemory = mutation({
  args: {
    kind: v.union(v.literal("memory"), v.literal("document")),
    title: v.string(),
    content: v.string(),
    tags: v.array(v.string())
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("memories", {
      ...args,
      createdAt: now,
      updatedAt: now
    });
  }
});

export const updateMemory = mutation({
  args: {
    memoryId: v.id("memories"),
    kind: v.optional(v.union(v.literal("memory"), v.literal("document"))),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    tags: v.optional(v.array(v.string()))
  },
  handler: async (ctx, args) => {
    const { memoryId, ...patch } = args;
    await ctx.db.patch(memoryId, {
      ...patch,
      updatedAt: Date.now()
    });
  }
});

export const deleteMemory = mutation({
  args: {
    memoryId: v.id("memories")
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.memoryId);
  }
});

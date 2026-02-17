import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listTasks = query({
  args: {},
  handler: async (ctx) => {
    const tasks = await ctx.db.query("tasks").withIndex("by_updatedAt").order("desc").collect();
    return tasks;
  }
});

export const futureTasks = query({
  args: { now: v.number() },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_startedAt", (q) => q.gte("startedAt", args.now))
      .order("asc")
      .collect();
    return tasks;
  }
});

export const createTask = mutation({
  args: {
    title: v.string(),
    status: v.string(),
    statusReason: v.optional(v.string()),
    repo: v.optional(v.string()),
    startedAt: v.number(),
    summary: v.string(),
    plan: v.string()
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("tasks", {
      title: args.title,
      status: args.status,
      statusReason: args.statusReason,
      repo: args.repo,
      startedAt: args.startedAt,
      updatedAt: now,
      summary: args.summary,
      plan: args.plan,
      messages: []
    });
  }
});

export const updateTask = mutation({
  args: {
    taskId: v.id("tasks"),
    title: v.optional(v.string()),
    status: v.optional(v.string()),
    statusReason: v.optional(v.string()),
    repo: v.optional(v.string()),
    startedAt: v.optional(v.number()),
    summary: v.optional(v.string()),
    plan: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const { taskId, ...patch } = args;
    await ctx.db.patch(taskId, {
      ...patch,
      updatedAt: Date.now()
    });
  }
});

export const deleteTask = mutation({
  args: {
    taskId: v.id("tasks")
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.taskId);
  }
});

export const appendCommunication = mutation({
  args: {
    taskId: v.id("tasks"),
    body: v.string(),
    author: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    const nextMessage = {
      body: args.body,
      author: args.author,
      createdAt: Date.now()
    };

    await ctx.db.patch(args.taskId, {
      messages: [...task.messages, nextMessage],
      updatedAt: Date.now()
    });
  }
});

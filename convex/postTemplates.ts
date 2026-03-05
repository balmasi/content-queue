import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("postTemplates").order("asc").collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    prompt: v.string(),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    if (args.isDefault) {
      const current = await ctx.db
        .query("postTemplates")
        .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
        .collect();
      for (const t of current) await ctx.db.patch(t._id, { isDefault: false, updatedAt: now });
    }

    const id = await ctx.db.insert("postTemplates", {
      name: args.name,
      prompt: args.prompt,
      isDefault: !!args.isDefault,
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.get(id);
  },
});

export const update = mutation({
  args: {
    id: v.id("postTemplates"),
    name: v.optional(v.string()),
    prompt: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    if (args.isDefault) {
      const current = await ctx.db
        .query("postTemplates")
        .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
        .collect();
      for (const t of current) await ctx.db.patch(t._id, { isDefault: false, updatedAt: now });
    }

    const { id, ...rest } = args;
    await ctx.db.patch(id, { ...rest, updatedAt: now });
    return await ctx.db.get(id);
  },
});

export const remove = mutation({
  args: { id: v.id("postTemplates") },
  handler: async (ctx, { id }) => {
    const target = await ctx.db.get(id);
    if (!target) return { ok: true };
    if (target.isDefault) throw new Error("Default template cannot be deleted");

    const fallback = await ctx.db.query("postTemplates").withIndex("by_isDefault", (q) => q.eq("isDefault", true)).first();
    if (!fallback) throw new Error("Default template missing");

    const items = await ctx.db.query("items").collect();
    const now = Date.now();
    for (const item of items) {
      if (item.postTemplateId === id) await ctx.db.patch(item._id, { postTemplateId: fallback._id, updatedAt: now });
    }

    await ctx.db.delete(id);
    return { ok: true };
  },
});

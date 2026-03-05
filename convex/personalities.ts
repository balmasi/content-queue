import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("personalities").order("asc").collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    tonePreset: v.string(),
    toneRules: v.string(),
    styleNotes: v.string(),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    if (args.isDefault) {
      const current = await ctx.db
        .query("personalities")
        .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
        .collect();
      for (const p of current) await ctx.db.patch(p._id, { isDefault: false, updatedAt: now });
    }

    const id = await ctx.db.insert("personalities", {
      name: args.name,
      tonePreset: args.tonePreset,
      toneRules: args.toneRules,
      styleNotes: args.styleNotes,
      isDefault: !!args.isDefault,
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.get(id);
  },
});

export const update = mutation({
  args: {
    id: v.id("personalities"),
    name: v.optional(v.string()),
    tonePreset: v.optional(v.string()),
    toneRules: v.optional(v.string()),
    styleNotes: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    if (args.isDefault) {
      const current = await ctx.db
        .query("personalities")
        .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
        .collect();
      for (const p of current) await ctx.db.patch(p._id, { isDefault: false, updatedAt: now });
    }

    const { id, ...rest } = args;
    await ctx.db.patch(id, { ...rest, updatedAt: now });
    return await ctx.db.get(id);
  },
});

export const remove = mutation({
  args: { id: v.id("personalities") },
  handler: async (ctx, { id }) => {
    const target = await ctx.db.get(id);
    if (!target) return { ok: true };
    if (target.isDefault) throw new Error("Default persona cannot be deleted");

    let fallback = await ctx.db.query("personalities").withIndex("by_isDefault", (q) => q.eq("isDefault", true)).first();
    if (!fallback) {
      throw new Error("Default persona missing");
    }

    const items = await ctx.db.query("items").collect();
    const now = Date.now();
    for (const item of items) {
      if (item.personalityId === id) await ctx.db.patch(item._id, { personalityId: fallback._id, updatedAt: now });
    }

    await ctx.db.delete(id);
    return { ok: true };
  },
});

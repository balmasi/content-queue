import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db.query("items").withIndex("by_createdAt").order("desc").collect();

    const enriched = await Promise.all(
      items.map(async (item) => {
        const drafts = await ctx.db
          .query("drafts")
          .withIndex("by_itemId", (q) => q.eq("itemId", item._id))
          .order("desc")
          .take(1);
        const personality = await ctx.db.get(item.personalityId);
        const postTemplate = await ctx.db.get(item.postTemplateId);
        return {
          id: item._id,
          url: item.url,
          comment: item.comment,
          sourceText: item.sourceText,
          status: item.status,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          drafts: drafts.map((d) => ({ id: d._id, text: d.text, createdAt: d.createdAt })),
          personality,
          postTemplate,
        };
      }),
    );

    return enriched;
  },
});

export const create = mutation({
  args: {
    url: v.string(),
    comment: v.string(),
    personalityId: v.id("personalities"),
    postTemplateId: v.id("postTemplates"),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const id = await ctx.db.insert("items", {
      url: args.url,
      comment: args.comment,
      status: "INBOX",
      personalityId: args.personalityId,
      postTemplateId: args.postTemplateId,
      createdAt: now,
      updatedAt: now,
    });
    return await ctx.db.get(id);
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("items"),
    status: v.union(v.literal("INBOX"), v.literal("DRAFTING"), v.literal("REVIEW"), v.literal("POSTED")),
  },
  handler: async (ctx, { id, status }) => {
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
    return await ctx.db.get(id);
  },
});

export const getById = query({
  args: { id: v.id("items") },
  handler: async (ctx, { id }) => {
    const item = await ctx.db.get(id);
    if (!item) return null;
    const personality = await ctx.db.get(item.personalityId);
    const postTemplate = await ctx.db.get(item.postTemplateId);
    return {
      ...item,
      id: item._id,
      personality,
      postTemplate,
    };
  },
});

export const addDraftAndSetReview = mutation({
  args: {
    itemId: v.id("items"),
    text: v.string(),
  },
  handler: async (ctx, { itemId, text }) => {
    const now = Date.now();
    const draftId = await ctx.db.insert("drafts", { itemId, text, createdAt: now });
    await ctx.db.patch(itemId, { status: "REVIEW", updatedAt: now });
    return await ctx.db.get(draftId);
  },
});

export const generateDraft = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, { id }) => {
    const item = await ctx.db.get(id);
    if (!item) throw new Error("Item not found");

    const personality = await ctx.db.get(item.personalityId);
    const postTemplate = await ctx.db.get(item.postTemplateId);

    const draftText = `Use this source URL for context: ${item.url}\nCore angle from user: ${item.comment}\n\nPersona (${personality?.name ?? "Default"} / ${personality?.tonePreset ?? "AUTHENTIC_AUTHORITY"}):\n${personality?.toneRules ?? ""}\n${personality?.styleNotes ?? ""}\n\nPost template (${postTemplate?.name ?? "Default"}):\n${postTemplate?.prompt ?? "Write one polished LinkedIn post."}\n\nNow write one polished LinkedIn post.`;

    const now = Date.now();
    const draftId = await ctx.db.insert("drafts", { itemId: id, text: draftText, createdAt: now });
    await ctx.db.patch(id, { status: "REVIEW", updatedAt: now });
    return await ctx.db.get(draftId);
  },
});

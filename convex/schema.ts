import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  personalities: defineTable({
    name: v.string(),
    tonePreset: v.string(),
    toneRules: v.string(),
    styleNotes: v.string(),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_isDefault", ["isDefault"]),

  postTemplates: defineTable({
    name: v.string(),
    prompt: v.string(),
    isDefault: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_isDefault", ["isDefault"]),

  items: defineTable({
    url: v.string(),
    comment: v.string(),
    sourceText: v.optional(v.string()),
    status: v.union(v.literal("INBOX"), v.literal("DRAFTING"), v.literal("REVIEW"), v.literal("POSTED")),
    personalityId: v.id("personalities"),
    postTemplateId: v.id("postTemplates"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_createdAt", ["createdAt"]),

  drafts: defineTable({
    itemId: v.id("items"),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_itemId", ["itemId"]),
});

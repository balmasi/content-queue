import { mutation } from "./_generated/server";

const LINKEDIN_DEFAULT_TONE = `Write with grounded confidence. Be clear, direct, and practical.
Use short paragraphs and conversational phrasing.
Prioritize useful insights over hype.`;

const LINKEDIN_DEFAULT_TEMPLATE = `Write one polished LinkedIn post with this structure:
1) Hook (1-2 lines)
2) Core insight (short story or lesson)
3) Practical takeaway
4) Optional CTA line

Keep it readable with line breaks. Avoid fluff.`;

export const ensureDefaults = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    let defaultPersonality = await ctx.db
      .query("personalities")
      .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
      .first();

    if (!defaultPersonality) {
      const id = await ctx.db.insert("personalities", {
        name: "Default",
        tonePreset: "AUTHENTIC_AUTHORITY",
        toneRules: LINKEDIN_DEFAULT_TONE,
        styleNotes: "Conversational, direct, practical, one-sentence paragraphs.",
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      });
      defaultPersonality = await ctx.db.get(id);
    }

    let defaultTemplate = await ctx.db
      .query("postTemplates")
      .withIndex("by_isDefault", (q) => q.eq("isDefault", true))
      .first();

    if (!defaultTemplate) {
      const id = await ctx.db.insert("postTemplates", {
        name: "Default",
        prompt: LINKEDIN_DEFAULT_TEMPLATE,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      });
      defaultTemplate = await ctx.db.get(id);
    }

    return { defaultPersonality, defaultTemplate };
  },
});

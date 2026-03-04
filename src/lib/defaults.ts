import { prisma } from "@/lib/prisma";
import { LINKEDIN_DEFAULT_TEMPLATE, LINKEDIN_DEFAULT_TONE } from "@/lib/linkedinDefaults";

export async function ensureDefaultPersonality() {
  const existing = await prisma.personality.findFirst({ where: { isDefault: true } });
  if (existing) return existing;

  return prisma.personality.create({
    data: {
      name: "Default",
      tonePreset: "AUTHENTIC_AUTHORITY",
      toneRules: LINKEDIN_DEFAULT_TONE,
      styleNotes: "Conversational, direct, practical, one-sentence paragraphs.",
      isDefault: true,
    },
  });
}

export async function ensureDefaultTemplate() {
  const existing = await prisma.postTemplate.findFirst({ where: { isDefault: true } });
  if (existing) return existing;

  return prisma.postTemplate.create({
    data: {
      name: "Default",
      prompt: LINKEDIN_DEFAULT_TEMPLATE,
      isDefault: true,
    },
  });
}

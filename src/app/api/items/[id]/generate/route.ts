import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDraftFromItem } from "@/lib/generateDraft";
import { ensureDefaultPersonality, ensureDefaultTemplate } from "@/lib/defaults";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const item = await prisma.item.findUnique({
    where: { id },
    include: { personality: true, postTemplate: true },
  });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const [defaultPersonality, defaultTemplate] = await Promise.all([
    ensureDefaultPersonality(),
    ensureDefaultTemplate(),
  ]);

  const personality = item.personality ?? defaultPersonality;
  const postTemplate = item.postTemplate ?? defaultTemplate;

  const draftText = generateDraftFromItem({
    url: item.url,
    comment: item.comment,
    personality: {
      name: personality.name,
      tonePreset: personality.tonePreset,
      toneRules: personality.toneRules,
      styleNotes: personality.styleNotes,
    },
    postTemplate: {
      name: postTemplate.name,
      prompt: postTemplate.prompt,
    },
  });

  const draft = await prisma.draft.create({
    data: {
      itemId: item.id,
      text: draftText,
    },
  });

  await prisma.item.update({
    where: { id: item.id },
    data: { status: "REVIEW" },
  });

  return NextResponse.json({ draft });
}

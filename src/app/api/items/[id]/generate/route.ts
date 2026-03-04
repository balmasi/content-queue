import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDraftFromItem } from "@/lib/generateDraft";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const item = await prisma.item.findUnique({
    where: { id },
    include: { personality: true },
  });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const personality =
    item.personality ??
    (await prisma.personality.findFirst({ where: { isDefault: true } }));

  if (!personality) {
    return NextResponse.json({ error: "No personality profile found" }, { status: 400 });
  }

  const draftText = generateDraftFromItem({
    url: item.url,
    comment: item.comment,
    personality: {
      name: personality.name,
      tonePreset: personality.tonePreset,
      toneRules: personality.toneRules,
      styleNotes: personality.styleNotes,
      structureTemplate: personality.structureTemplate,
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

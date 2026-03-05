import { NextResponse } from "next/server";
import { convexQuery, convexMutation } from "@/lib/convex";
import { generateDraftFromItem } from "@/lib/generateDraft";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  await convexMutation("defaults:ensureDefaults", {});
  const item = await convexQuery("items:getById", { id });

  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const personality = item.personality ?? { name: "Default", tonePreset: "AUTHENTIC_AUTHORITY", toneRules: "", styleNotes: "" };
  const postTemplate = item.postTemplate ?? { name: "Default", prompt: "Write one polished LinkedIn post." };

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

  const draft = await convexMutation("items:addDraftAndSetReview", {
    itemId: id,
    text: draftText,
  });

  return NextResponse.json({ draft });
}

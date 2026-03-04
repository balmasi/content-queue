import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  LINKEDIN_DEFAULT_STRUCTURE,
  LINKEDIN_DEFAULT_TONE,
} from "@/lib/linkedinDefaults";

const createItemSchema = z.object({
  url: z.string().url(),
  comment: z.string().min(1),
  personalityId: z.string().optional(),
});

async function ensureDefaultPersonality() {
  const existing = await prisma.personality.findFirst({ where: { isDefault: true } });
  if (existing) return existing;

  return prisma.personality.create({
    data: {
      name: "LinkedIn Default",
      tonePreset: "AUTHENTIC_AUTHORITY",
      toneRules: LINKEDIN_DEFAULT_TONE,
      styleNotes: "Conversational, direct, and peer-to-peer.",
      structureTemplate: LINKEDIN_DEFAULT_STRUCTURE,
      isDefault: true,
    },
  });
}

export async function GET() {
  const [items, personalities] = await Promise.all([
    prisma.item.findMany({
      include: { drafts: { orderBy: { createdAt: "desc" }, take: 1 }, personality: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.personality.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return NextResponse.json({ items, personalities });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createItemSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const defaultPersonality = await ensureDefaultPersonality();

  const item = await prisma.item.create({
    data: {
      url: parsed.data.url,
      comment: parsed.data.comment,
      personalityId: parsed.data.personalityId ?? defaultPersonality.id,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureDefaultPersonality } from "@/lib/defaults";

const personalitySchema = z.object({
  name: z.string().min(1),
  tonePreset: z.string().min(1).default("AUTHENTIC_AUTHORITY"),
  toneRules: z.string().default(""),
  styleNotes: z.string().default(""),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  await ensureDefaultPersonality();
  const personalities = await prisma.personality.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ personalities });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = personalitySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.isDefault) {
    await prisma.personality.updateMany({ data: { isDefault: false } });
  }

  const personality = await prisma.personality.create({ data: parsed.data });
  return NextResponse.json({ personality }, { status: 201 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  tonePreset: z.string().min(1).optional(),
  toneRules: z.string().optional(),
  styleNotes: z.string().optional(),
  structureTemplate: z.string().optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.isDefault) {
    await prisma.personality.updateMany({ data: { isDefault: false } });
  }

  const personality = await prisma.personality.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ personality });
}

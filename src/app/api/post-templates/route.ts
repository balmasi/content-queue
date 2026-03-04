import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureDefaultTemplate } from "@/lib/defaults";

const templateSchema = z.object({
  name: z.string().min(1),
  prompt: z.string().min(20),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  await ensureDefaultTemplate();
  const postTemplates = await prisma.postTemplate.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ postTemplates });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = templateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.isDefault) {
    await prisma.postTemplate.updateMany({ data: { isDefault: false } });
  }

  const postTemplate = await prisma.postTemplate.create({ data: parsed.data });
  return NextResponse.json({ postTemplate }, { status: 201 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureDefaultTemplate } from "@/lib/defaults";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  prompt: z.string().min(20).optional(),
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
    await prisma.postTemplate.updateMany({ data: { isDefault: false } });
  }

  const postTemplate = await prisma.postTemplate.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ postTemplate });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const target = await prisma.postTemplate.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ ok: true });

  if (target.isDefault) {
    return NextResponse.json({ error: "Default template cannot be deleted" }, { status: 400 });
  }

  const fallback = await ensureDefaultTemplate();
  await prisma.item.updateMany({ where: { postTemplateId: id }, data: { postTemplateId: fallback.id } });
  await prisma.postTemplate.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}

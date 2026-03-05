import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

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

  const postTemplate = await convexMutation("postTemplates:update", { id, ...parsed.data });
  return NextResponse.json({ postTemplate });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    await convexMutation("postTemplates:remove", { id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Delete failed" }, { status: 400 });
  }
}

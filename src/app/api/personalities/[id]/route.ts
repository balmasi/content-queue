import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  tonePreset: z.string().min(1).optional(),
  toneRules: z.string().optional(),
  styleNotes: z.string().optional(),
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

  const personality = await convexMutation("personalities:update", { id, ...parsed.data });

  return NextResponse.json({ personality });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    await convexMutation("personalities:remove", { id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Delete failed" }, { status: 400 });
  }
}

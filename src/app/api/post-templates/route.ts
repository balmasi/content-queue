import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const templateSchema = z.object({
  name: z.string().min(1),
  prompt: z.string().min(20),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  await convexMutation("defaults:ensureDefaults", {});
  const postTemplates = await convexQuery("postTemplates:list", {});
  return NextResponse.json({ postTemplates });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = templateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const postTemplate = await convexMutation("postTemplates:create", parsed.data);
  return NextResponse.json({ postTemplate }, { status: 201 });
}

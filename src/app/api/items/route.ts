import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const createItemSchema = z.object({
  url: z.string().url(),
  comment: z.string().min(1),
  personalityId: z.string().optional(),
  postTemplateId: z.string().optional(),
});

export async function GET() {
  await convexMutation("defaults:ensureDefaults", {});

  const [items, personalities, postTemplates] = await Promise.all([
    convexQuery("items:list", {}),
    convexQuery("personalities:list", {}),
    convexQuery("postTemplates:list", {}),
  ]);

  return NextResponse.json({ items, personalities, postTemplates });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = createItemSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const defaults = await convexMutation("defaults:ensureDefaults", {});

  const item = await convexMutation("items:create", {
    url: parsed.data.url,
    comment: parsed.data.comment,
    personalityId: parsed.data.personalityId ?? defaults.defaultPersonality._id,
    postTemplateId: parsed.data.postTemplateId ?? defaults.defaultTemplate._id,
  });

  return NextResponse.json({ item }, { status: 201 });
}

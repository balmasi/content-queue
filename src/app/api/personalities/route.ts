import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const personalitySchema = z.object({
  name: z.string().min(1),
  tonePreset: z.string().min(1).default("AUTHENTIC_AUTHORITY"),
  toneRules: z.string().default(""),
  styleNotes: z.string().default(""),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  await convexMutation("defaults:ensureDefaults", {});
  const personalities = await convexQuery("personalities:list", {});
  return NextResponse.json({ personalities });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = personalitySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const personality = await convexMutation("personalities:create", parsed.data);
  return NextResponse.json({ personality }, { status: 201 });
}

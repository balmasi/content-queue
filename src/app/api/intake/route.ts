import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const intakeSchema = z.object({
  url: z.string().url(),
  comment: z.string().min(1),
  personalityId: z.string().optional(),
  postTemplateId: z.string().optional(),
  personalityName: z.string().min(1).optional(),
  postTemplateName: z.string().min(1).optional(),
});

function extractToken(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }

  return req.headers.get("x-api-key")?.trim() ?? "";
}

export async function POST(req: Request) {
  const configuredKey = process.env.INTAKE_API_KEY;
  if (!configuredKey) {
    return NextResponse.json(
      { error: "INTAKE_API_KEY is not configured on the server." },
      { status: 503 },
    );
  }

  const token = extractToken(req);
  if (token !== configuredKey) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = intakeSchema.safeParse(body);

  if (!parsed.success) {
    const { fieldErrors, formErrors } = parsed.error.flatten();
    return NextResponse.json({ fieldErrors, formErrors }, { status: 400 });
  }

  const payload = parsed.data;
  const defaults = await convexMutation("defaults:ensureDefaults", {});

  const [personalities, templates] = await Promise.all([
    convexQuery("personalities:list", {}),
    convexQuery("postTemplates:list", {}),
  ]);

  const personalityByName = payload.personalityName
    ? personalities.find((p: { name: string }) => p.name === payload.personalityName)
    : null;
  const templateByName = payload.postTemplateName
    ? templates.find((t: { name: string }) => t.name === payload.postTemplateName)
    : null;

  const item = await convexMutation("items:create", {
    url: payload.url,
    comment: payload.comment,
    personalityId: payload.personalityId ?? personalityByName?._id ?? defaults.defaultPersonality._id,
    postTemplateId: payload.postTemplateId ?? templateByName?._id ?? defaults.defaultTemplate._id,
  });

  return NextResponse.json({ item }, { status: 201 });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureDefaultPersonality, ensureDefaultTemplate } from "@/lib/defaults";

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

  const [defaultPersonality, defaultTemplate] = await Promise.all([
    ensureDefaultPersonality(),
    ensureDefaultTemplate(),
  ]);

  const [personalityByName, templateByName] = await Promise.all([
    payload.personalityName
      ? prisma.personality.findFirst({ where: { name: payload.personalityName } })
      : Promise.resolve(null),
    payload.postTemplateName
      ? prisma.postTemplate.findFirst({ where: { name: payload.postTemplateName } })
      : Promise.resolve(null),
  ]);

  const item = await prisma.item.create({
    data: {
      url: payload.url,
      comment: payload.comment,
      personalityId:
        payload.personalityId ?? personalityByName?.id ?? defaultPersonality.id,
      postTemplateId:
        payload.postTemplateId ?? templateByName?.id ?? defaultTemplate.id,
    },
    include: {
      personality: true,
      postTemplate: true,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}

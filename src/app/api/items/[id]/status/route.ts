import { NextResponse } from "next/server";
import { z } from "zod";
import { convexQuery, convexMutation } from "@/lib/convex";

const statusSchema = z.object({
  status: z.enum(["INBOX", "DRAFTING", "REVIEW", "POSTED"]),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = statusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const item = await convexMutation("items:updateStatus", {
    id,
    status: parsed.data.status,
  });

  return NextResponse.json({ item });
}

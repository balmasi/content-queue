import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

http.route({
  path: "/intake",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const configuredKey = process.env.INTAKE_API_KEY;
    if (!configuredKey) {
      return new Response(JSON.stringify({ error: "INTAKE_API_KEY is not configured on the server." }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    }

    const auth = req.headers.get("authorization");
    const bearer = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
    const xApiKey = req.headers.get("x-api-key")?.trim() ?? "";
    const token = bearer || xApiKey;

    if (token !== configuredKey) return unauthorized();

    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url : "";
    const comment = typeof body?.comment === "string" ? body.comment : "";
    const personalityId = typeof body?.personalityId === "string" ? body.personalityId : undefined;
    const postTemplateId = typeof body?.postTemplateId === "string" ? body.postTemplateId : undefined;
    const personalityName = typeof body?.personalityName === "string" ? body.personalityName : undefined;
    const postTemplateName = typeof body?.postTemplateName === "string" ? body.postTemplateName : undefined;

    if (!url || !comment) {
      return new Response(JSON.stringify({ error: "url and comment are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const defaults = await ctx.runMutation(api.defaults.ensureDefaults, {});
    const [personalities, templates] = await Promise.all([
      ctx.runQuery(api.personalities.list, {}),
      ctx.runQuery(api.postTemplates.list, {}),
    ]);

    const personalityByName = personalityName
      ? personalities.find((p) => p.name === personalityName)
      : null;
    const templateByName = postTemplateName
      ? templates.find((t) => t.name === postTemplateName)
      : null;

    const item = await ctx.runMutation(api.items.create, {
      url,
      comment,
      personalityId: personalityId ?? personalityByName?._id ?? defaults.defaultPersonality!._id,
      postTemplateId: postTemplateId ?? templateByName?._id ?? defaults.defaultTemplate!._id,
    });

    return new Response(JSON.stringify({ item }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;

import { ConvexHttpClient } from "convex/browser";

function client() {
  const url = process.env.CONVEX_URL;
  if (!url) throw new Error("CONVEX_URL is not configured");
  return new ConvexHttpClient(url);
}

export async function convexQuery(name: string, args: Record<string, unknown> = {}) {
  return (client() as any).query(name, args);
}

export async function convexMutation(name: string, args: Record<string, unknown> = {}) {
  return (client() as any).mutation(name, args);
}

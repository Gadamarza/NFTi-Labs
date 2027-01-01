import { allowedDeckUrl, readDeckConfig } from "../../../../lib/deck-endpoint.js";
import { clientKey, limited } from "../../../../lib/rate-limit.js";

export async function POST(request) {
  if (limited("investor-resend:" + clientKey(request), 6)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const cfg = await readDeckConfig();
  const target = cfg.resend || cfg.request;
  if (!target) {
    return Response.json({ error: "Deck request endpoint is not configured" }, { status: 503 });
  }
  if (!allowedDeckUrl(target)) {
    return Response.json({ error: "Deck request endpoint is not an allowed preview host" }, { status: 500 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const upstream = await fetch(target, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ action: "resend", email: body.email })
  });
  const text = await upstream.text();
  return new Response(text || JSON.stringify({ ok: upstream.ok }), {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") || "application/json" }
  });
}

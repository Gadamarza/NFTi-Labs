import { allowedDeckUrl, readDeckConfig } from "../../../../lib/deck-endpoint.js";

export async function POST(request) {
  const cfg = await readDeckConfig();
  if (!cfg.request) {
    return Response.json({ error: "Deck request endpoint is not configured" }, { status: 503 });
  }
  if (!allowedDeckUrl(cfg.request)) {
    return Response.json({ error: "Deck request endpoint is not an allowed preview host" }, { status: 500 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const upstream = await fetch(cfg.request, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body)
  });
  const text = await upstream.text();
  return new Response(text || JSON.stringify({ ok: upstream.ok }), {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") || "application/json" }
  });
}

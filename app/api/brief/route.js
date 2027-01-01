import { sql } from "../../../lib/db.js";

const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= 8) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

function clean(value, max) {
  return String(value || "").trim().slice(0, max);
}

async function emailBrief(payload) {
  const upstream = await fetch("https://formsubmit.co/ajax/agarza@nftilabs.com", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload)
  });
  return upstream.ok;
}

export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (limited(ip)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (clean(body.website, 80)) {
    return Response.json({ ok: true });
  }

  const name = clean(body.name, 120);
  const email = clean(body.email, 160);
  const organization = clean(body.organization, 160);
  const interest = clean(body.interest, 80);
  const message = clean(body.message, 4000);

  if (!name || !email || !email.includes("@") || !interest) {
    return Response.json({ error: "Name, email, and interest are required" }, { status: 400 });
  }

  let emailed = false;
  try {
    emailed = await emailBrief({
      name,
      email,
      organization,
      interest,
      message,
      _subject: "NFTi Labs brief request",
      _template: "table",
      _captcha: "false"
    });
  } catch {
    emailed = false;
  }

  try {
    await sql(
      "insert into briefs (name, email, organization, interest, message, emailed) values ($1, $2, $3, $4, $5, $6)",
      [name, email, organization, interest, message, emailed]
    );
  } catch {
    if (!emailed) {
      return Response.json({ error: "Delivery failed" }, { status: 502 });
    }
  }

  return Response.json({ ok: true, emailed });
}

export async function GET() {
  const rows = await sql(
    "select id, created_at, name, email, organization, interest, message, emailed from briefs order by id desc limit 100"
  );
  return Response.json({ briefs: rows }, { headers: { "cache-control": "private, no-store" } });
}

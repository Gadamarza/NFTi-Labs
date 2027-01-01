import { requireIdentity } from "../../cursor/identity.js";
import { sql } from "../../lib/db.js";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function GET(request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return new Response("Forbidden", { status: 403 });
  }

  const rows = await sql(
    "select id, created_at, name, email, organization, interest, message, emailed from briefs order by id desc limit 100"
  );

  const items = rows.length
    ? rows.map((b) => `<article class="about-card" style="margin-top:1rem">
        <h2>${escapeHtml(b.name)} · ${escapeHtml(b.interest)}</h2>
        <p>${escapeHtml(b.email)}${b.organization ? " · " + escapeHtml(b.organization) : ""} · ${escapeHtml(b.created_at)} · ${b.emailed ? "emailed" : "stored"}</p>
        <p>${escapeHtml(b.message)}</p>
      </article>`).join("")
    : "<p class=\"lede sage\">No briefs yet.</p>";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Brief inbox — NFTi LABS preview</title>
  <link rel="stylesheet" href="/css/site.css" />
</head>
<body>
  <main class="wrap section">
    <span class="tag tag-sage">Preview only</span>
    <h1 class="display">Brief inbox</h1>
    <p class="lede sage">Briefs submitted on this preview are stored here. This page is only for the signed-in owner.</p>
    ${items}
  </main>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8"
};

const BLOCKED = new Set(["app", "lib", "node_modules", ".git", ".next", "package.json", "package-lock.json", "next.config.mjs"]);

function safeJoin(parts) {
  const resolved = path.resolve(ROOT, ...parts);
  if (!resolved.startsWith(ROOT)) return null;
  return resolved;
}

async function fileResponse(filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const type = TYPES[ext];
  if (!type) return null;
  const data = await readFile(filePath);
  return new Response(data, {
    status,
    headers: {
      "content-type": type,
      "x-robots-tag": "noindex, nofollow",
      "cache-control": ext === ".html" ? "no-store" : "public, max-age=300"
    }
  });
}

export async function GET(_request, context) {
  const params = await context.params;
  const parts = params.path || [];
  if (parts.some((part) => part === ".." || BLOCKED.has(part))) {
    return new Response("Not found", { status: 404 });
  }

  const candidates = [];
  if (parts.length === 0) {
    candidates.push(safeJoin(["index.html"]));
  } else {
    const joined = safeJoin(parts);
    if (joined) {
      candidates.push(joined);
      candidates.push(path.join(joined, "index.html"));
    }
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const info = await stat(candidate);
      if (info.isFile()) {
        const response = await fileResponse(candidate);
        if (response) return response;
      }
    } catch {
      // try next candidate
    }
  }

  try {
    const notFound = await fileResponse(path.join(ROOT, "404.html"), 404);
    if (notFound) return notFound;
  } catch {
    // fall through
  }
  return new Response("Not found", { status: 404 });
}

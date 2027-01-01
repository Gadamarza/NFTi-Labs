import { readFile } from "node:fs/promises";
import path from "node:path";

export async function readDeckConfig() {
  const source = await readFile(path.join(process.cwd(), "js/config.js"), "utf8");
  const request = source.match(/DECK_REQUEST_ENDPOINT:\s*"([^"]*)"/);
  const resend = source.match(/DECK_RESEND_ENDPOINT:\s*"([^"]*)"/);
  return {
    request: request ? request[1] : "",
    resend: resend ? resend[1] : ""
  };
}

export function allowedDeckUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".apps.grok.bot");
  } catch {
    return false;
  }
}

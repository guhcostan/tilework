// Prints the IndexNow submission (https://www.indexnow.org/documentation) for the pages whose HTML
// differs from the published site, or nothing when no page changed. Comparing the HTML, not the
// sitemap dates, also catches titles, descriptions and shared markup that live in build.mjs.
// Usage: node build.mjs && node indexnow.mjs. It only prints; the Pages workflow sends it after the deploy.
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(import.meta.dirname, "dist");
const SITE = "https://guhcostan.github.io/tilework/";

const urls = [...fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const changed = await Promise.all(urls.map(async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok && res.status !== 404) throw new Error(url + ": HTTP " + res.status);
  return !res.ok || (await res.text()) !== fs.readFileSync(path.join(OUT, url.slice(SITE.length), "index.html"), "utf8");
}));
const urlList = urls.filter((_, i) => changed[i]);
const key = fs.readdirSync(OUT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).replace(".txt", "");
if (urlList.length) console.log(JSON.stringify({ host: new URL(SITE).host, key, keyLocation: SITE + key + ".txt", urlList }));

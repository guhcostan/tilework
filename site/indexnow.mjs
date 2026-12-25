// Prints the IndexNow submission (https://www.indexnow.org/documentation) for the pages whose
// lastmod differs from the published sitemap, or nothing when no page changed.
// Usage: node build.mjs && node indexnow.mjs. It only prints; the Pages workflow sends it after the deploy.
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(import.meta.dirname, "dist");
const SITE = "https://guhcostan.github.io/tilework/";
const entries = (xml) => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [m[1], m[2] ?? ""]));

const built = entries(fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8"));
const res = await fetch(SITE + "sitemap.xml", { signal: AbortSignal.timeout(20_000) });
if (!res.ok && res.status !== 404) throw new Error("published sitemap: HTTP " + res.status);
const live = res.ok ? entries(await res.text()) : new Map();
const urlList = [...built].filter(([url, mod]) => live.get(url) !== mod).map(([url]) => url);
const key = fs.readdirSync(OUT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).replace(".txt", "");
if (urlList.length) console.log(JSON.stringify({ host: new URL(SITE).host, key, keyLocation: SITE + key + ".txt", urlList }));

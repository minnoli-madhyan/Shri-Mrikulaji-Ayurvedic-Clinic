// scripts/indexnow.mjs — after a live deploy, tell Bing (and the other IndexNow search engines)
// which pages exist, so they recrawl soon. ChatGPT search and Copilot answer from Bing's index.
// Usage: node scripts/indexnow.mjs   (reads the URLs from the live sitemap)
// The key is the name of the public/<key>.txt file, which proves this site sent the request.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://shrimac.com';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const keyFile = fs.readdirSync(path.join(ROOT, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('No IndexNow key file (public/<32 hex>.txt) found');
const key = keyFile.slice(0, -4);

const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList }),
});
console.log(`[indexnow] ${urlList.length} URLs sent, response ${res.status}`);

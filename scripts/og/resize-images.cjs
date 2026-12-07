// Re-encodes site images to sensible sizes with Chrome's WebP encoder (no extra deps besides puppeteer-core).
// Source is always the committed photo (git HEAD), so this can be re-run safely.  Usage: node scripts/og/resize-images.cjs
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const ROOT = path.resolve(__dirname, '../..');
const P = (p) => path.join(ROOT, 'public/images', p);
const CHROME = process.env.CHROME_PATH || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';

// [source, output, max width, quality]
const JOBS = [
  ['doctors/Rajendra_singh.webp', 'doctors/Rajendra_singh.webp', 720, 0.8],
  ['doctors/Lalitendra_Singh.webp', 'doctors/Lalitendra_Singh.webp', 720, 0.8],
  ['doctors/Mridul_Sengar.webp', 'doctors/Mridul_Sengar.webp', 720, 0.8],
  ['doctors/clinic_manager.webp', 'doctors/clinic_manager.webp', 720, 0.8],
  ['doctors/Rajendra_singh.webp', 'doctors/thumb/Rajendra_singh.webp', 112, 0.82],
  ['doctors/Lalitendra_Singh.webp', 'doctors/thumb/Lalitendra_Singh.webp', 112, 0.82],
  ['doctors/Mridul_Sengar.webp', 'doctors/thumb/Mridul_Sengar.webp', 112, 0.82],
  ['doctors/Rajendra_singh.webp', 'doctors/sm/Rajendra_singh.webp', 240, 0.8],
  ['doctors/Lalitendra_Singh.webp', 'doctors/sm/Lalitendra_Singh.webp', 240, 0.8],
  ['doctors/Mridul_Sengar.webp', 'doctors/sm/Mridul_Sengar.webp', 240, 0.8],
  ['SMAC_logo.webp', 'SMAC_logo.webp', 128, 0.85],
  ['about-bg.webp', 'about-bg-800.webp', 800, 0.72],
];

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
  const pg = await b.newPage();
  for (const [src, out, maxW, q] of JOBS) {
    // Always resize from the current committed photo (git), never from _originals (older shots).
    const orig = P('.src-' + path.basename(src));
    fs.writeFileSync(orig, require('child_process').execFileSync('git', ['show', 'HEAD:public/images/' + src], { cwd: ROOT, maxBuffer: 1 << 26 }));

    const data = 'data:image/webp;base64,' + fs.readFileSync(orig).toString('base64');
    const res = await pg.evaluate(async (data, maxW, q) => {
      const img = new Image(); img.src = data; await img.decode();
      const s = Math.min(1, maxW / img.naturalWidth);
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      return { url: c.toDataURL('image/webp', q), w: img.naturalWidth, h: img.naturalHeight, ow: c.width };
    }, data, maxW, q);
    fs.mkdirSync(path.dirname(P(out)), { recursive: true });
    const buf = Buffer.from(res.url.split(',')[1], 'base64');
    fs.writeFileSync(P(out), buf);
    fs.unlinkSync(orig);
    console.log(out, `${res.w}x${res.h} -> ${res.ow}w`, Math.round(buf.length / 1024) + 'KB');
  }
  await b.close();
})();

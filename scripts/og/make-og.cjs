// Generates the 1200x630 link-preview (Open Graph) images in public/images/og/.
// Theme D2: green #1E5B3A, haldi #E8A317, ink #1C1A17, paper #FFFBF2; Rozha One + Mukta.
// Needs puppeteer-core and a local Chrome:  node scripts/og/make-og.cjs
// (puppeteer-core is not a project dependency; set NODE_PATH to a node_modules that has it.)
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '../..');
const IMG = (p) => 'file:///' + path.join(ROOT, 'public/images', p).split(path.sep).join('/');
const OUT = path.join(ROOT, 'public/images/og');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe';

const DOCS = ['doctors/Rajendra_singh.webp', 'doctors/Lalitendra_Singh.webp', 'doctors/Mridul_Sengar.webp'];

const PAGES = [
  { name: 'home', kicker: 'Since 1975 · Sikandra Rao, Hathras', title: 'Shree Mrikula Ji<br>Ayurvedic Clinic', sub: 'Three generations of Vaidyas · in clinic or online', photo: 'about-bg.webp', docs: true },
  { name: 'prakriti', kicker: 'Free · Hindi or English', title: 'Know your Prakriti', sub: 'Your Ayurvedic body type, with a simple diet and daily-routine plan', art: 'dosha' },
  { name: 'doctors', kicker: 'Our Vaidyas', title: 'Three generations,<br>one family', sub: 'Consult in Sikandra Rao or online', photo: 'about-bg.webp', docs: true },
  { name: 'services', kicker: 'Ayurvedic treatments', title: 'Care for the whole body', sub: 'Digestion, joints, skin, kidney, women’s and child health, Panchakarma', photo: 'services-bg.webp' },
  { name: 'appointment', kicker: 'Book a Vaidya', title: 'In clinic or online', sub: 'Choose a Vaidya, a day and a 15-minute slot', photo: 'about-bg.webp', docs: true },
  { name: 'about', kicker: 'Our story', title: 'Ayurveda in Sikandra Rao since 1975', sub: 'Founded by Vaidh Rajendra Singh', photo: 'doctors/Rajendra_singh.webp', portrait: true },
  { name: 'contact', kicker: 'Visit or call', title: 'GT Road, Sikandra Rao', sub: 'Every day 8 AM–2 PM and 4 PM–6 PM · +91 97599 91759', photo: 'about-bg.webp' },
  { name: 'products', kicker: 'Ayurvedic medicines', title: 'From our dispensary', sub: 'Medicines and products used at the clinic', photo: 'services-page-bg.webp' },
  { name: 'blogs', kicker: 'Articles', title: 'Ayurveda, explained simply', sub: 'Notes from our Vaidyas', photo: 'ayurveda.webp' },
];

const DOSHA = `<div style="position:absolute;right:0;top:0;width:500px;height:630px;background:#1E5B3A;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px">` +
  [['वात', 'Vata', 'Air'], ['पित्त', 'Pitta', 'Fire'], ['कफ', 'Kapha', 'Earth · Water']].map(([h, e, m], i) =>
    `<div style="width:300px;height:150px;border-radius:24px;background:${['#FFFBF2', '#E8A317', '#FFFBF2'][i]};display:flex;align-items:center;gap:20px;padding:0 28px"><span style="font-family:Mukta;font-weight:800;font-size:58px;color:#1E5B3A">${h}</span><span style="font-weight:700;font-size:26px;line-height:1.1;color:#1C1A17">${e}<br><small style="font-weight:500;font-size:20px">${m}</small></span></div>`).join('') + '</div>';

const html = (p) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Rozha+One&family=Mukta:wght@500;700;800&display=block" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#FFFBF2;font-family:Mukta,sans-serif;color:#1C1A17;overflow:hidden;position:relative}
.photo{position:absolute;right:0;top:0;width:500px;height:630px;background:url('${p.photo ? IMG(p.photo) : ''}') center/cover;${p.portrait ? 'background-position:center 20%;' : ''}}
.photo:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#FFFBF2 0,rgba(255,251,242,0) 22%)}
.bar{position:absolute;left:0;top:0;width:14px;height:630px;background:#E8A317}
.txt{position:absolute;left:72px;top:70px;width:640px}
.logo{display:flex;align-items:center;gap:14px;margin-bottom:46px}
.logo img{width:62px;height:62px;object-fit:contain}
.logo span{font-weight:800;font-size:22px;color:#1E5B3A;letter-spacing:.3px}
.kicker{display:inline-block;background:#1E5B3A;color:#FFFBF2;font-weight:700;font-size:22px;padding:6px 16px;border-radius:6px;letter-spacing:.4px;text-transform:uppercase}
h1{font-family:'Rozha One',serif;font-weight:400;font-size:${p.title.length > 34 ? 62 : 72}px;line-height:1.05;margin:22px 0 18px;color:#1C1A17}
.sub{font-size:28px;line-height:1.3;font-weight:500;color:#3d3a34;max-width:600px}
.foot{position:absolute;left:0;bottom:0;width:700px;height:64px;background:#1E5B3A;color:#FFFBF2;display:flex;align-items:center;padding-left:72px;gap:28px;font-weight:700;font-size:24px}
.foot b{color:#E8A317}
.docs{position:absolute;right:36px;bottom:34px;display:flex}
.docs img{width:104px;height:104px;border-radius:50%;object-fit:cover;object-position:top;border:5px solid #FFFBF2;margin-left:-22px;box-shadow:0 6px 18px rgba(0,0,0,.3)}
</style></head><body>
${p.art === 'dosha' ? DOSHA : '<div class="photo"></div>'}<div class="bar"></div>
<div class="txt">
 <div class="logo"><img src="${IMG('SMAC_logo.webp')}"><span>Shree Mrikula Ji Ayurvedic Clinic</span></div>
 <div class="kicker">${p.kicker}</div>
 <h1>${p.title}</h1>
 <div class="sub">${p.sub}</div>
</div>
<div class="foot"><b>shrimac.com</b><span>+91 97599 91759</span></div>
${p.docs ? `<div class="docs">${DOCS.map((d) => `<img src="${IMG(d)}">`).join('')}</div>` : ''}
</body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--allow-file-access-from-files'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  const tmp = path.join(require('os').tmpdir(), 'smac-og.html');
  for (const p of PAGES) {
    fs.writeFileSync(tmp, html(p));
    await pg.goto('file:///' + tmp.split(path.sep).join('/'), { waitUntil: 'networkidle0' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(OUT, `${p.name}.jpg`), type: 'jpeg', quality: 86 });
    console.log('og', p.name);
  }
  await b.close();
})();

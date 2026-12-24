// Tiles the browser-acceptance screenshots into labelled JPEG contact sheets and prints them,
// base64-encoded between markers, to stdout so reviewers who cannot download Actions artifacts can
// still inspect the frames. Run only where screenshot publication is approved (same gate as the
// artifact upload). Usage: node scripts/contact-sheet.mjs [screenshot-dir]
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const dir = process.argv[2] ?? fileURLToPath(new URL('../test-results/browser', import.meta.url));
const files = readdirSync(dir).filter(f => f.endsWith('.png')).sort();
const groups = {
  founder: f => /^founder-/.test(f),
  pages: f => /^(desktop|mobile-390)-[a-z-]+\.png$/.test(f) && !/-(arrival|walk|portal-[a-z-]+)\.png$/.test(f) && !/multiplayer|-avatar-|-village-|-residences-|-territory-l-/.test(f),
  residences: f => /-residences-/.test(f),
  'territory-l': f => /-territory-l-/.test(f),
  village: f => /-village-/.test(f),
  avatar: f => /-avatar-|multiplayer/.test(f),
  'walks-desktop': f => f.startsWith('desktop-') && /-(arrival|walk|portal-[a-z-]+)\.png$/.test(f),
  'walks-mobile': f => f.startsWith('mobile-390-') && /-(arrival|walk|portal-[a-z-]+)\.png$/.test(f),
};
const escape = s => s.replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]);
const browser = await chromium.launch();
// Forty frames to a sheet, each on a page of its own: the longest walks have hundreds, which one page cannot hold.
const sheets = Object.entries(groups).flatMap(([name, match]) => { const all = files.filter(match), out = []; for (let i = 0; i < all.length; i += 40) out.push([all.length > 40 ? name + '-' + (i / 40 + 1) : name, all.slice(i, i + 40)]); return out; });
for (const [name, chosen] of sheets) {
  const page = await browser.newPage({viewport: {width: 1400, height: 800}});
  const tiles = chosen.map(f => `<figure><img src="data:image/png;base64,${readFileSync(join(dir, f)).toString('base64')}"><figcaption>${escape(f)}</figcaption></figure>`).join('');
  await page.setContent(`<style>body{margin:0;background:#111;color:#eee;font:12px sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px}
    figure{margin:0}img{width:100%;height:220px;object-fit:contain;background:#000}figcaption{padding:2px 0}</style>${tiles}`);
  await page.waitForLoadState('load');
  const jpeg = await page.screenshot({type: 'jpeg', quality: 60, fullPage: true});
  console.log(`LEMURIA-CONTACT-SHEET-BEGIN ${name} ${chosen.length}`);
  console.log(jpeg.toString('base64').replace(/.{1,120}/g, '$&\n').trimEnd());
  console.log(`LEMURIA-CONTACT-SHEET-END ${name}`);
  await page.close();
}
await browser.close();

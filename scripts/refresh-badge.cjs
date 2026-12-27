const { readFile, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const leagues = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Sapphire', 'Ruby', 'Diamond'];
const levels = [
  'NEOPHYTE', 'APPRENTICE', 'PATHFINDER', 'SEEKER', 'VISIONARY', 'VOYAGER',
  'ADEPT', 'HACKER', 'MAGE', 'WIZARD', 'MASTER', 'GURU', 'LEGEND', 'GUARDIAN',
  'TITAN', 'SAGE', 'VANGUARD', 'SHOGUN', 'ASCENDED', 'MYTHIC', 'GRANDMASTER',
];

function badgeStats(inputs) {
  const stats = {};
  for (const key of ['level', 'rooms', 'badges']) {
    const input = inputs[key]?.trim();
    const value = Number(input);
    if (!/^\d+$/.test(input ?? '') || !Number.isSafeInteger(value) || value < (key === 'level' ? 1 : 0)) {
      throw new Error(`Enter a valid whole number for ${key}.`);
    }
    stats[key] = value;
  }
  const league = leagues.find((tier) => tier.toLowerCase() === inputs.league?.trim().toLowerCase());
  if (!league) throw new Error(`Choose a highest league: ${leagues.join(', ')}.`);
  const { level } = stats;
  const title = levels[level - 1];
  return { ...stats, league, level: `[0x${level.toString(16).toUpperCase()}]${title ? `[${title}]` : ''}` };
}

function updateHtml(html, stats) {
  for (const [name, value] of Object.entries(stats)) {
    const slot = new RegExp(`(<span\\b[^>]*\\bdata-stat="${name}"[^>]*>)[^<]*(</span>)`, 'g');
    if ([...html.matchAll(slot)].length !== 1) throw new Error(`Expected one badge field: ${name}.`);
    html = html.replace(slot, (_, start, end) => `${start}${value}${end}`);
  }
  return html;
}

async function renderBadge(html) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ channel: process.env.BADGE_BROWSER || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 160 }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(20000);
    await page.setContent(html, { waitUntil: 'load' });
    await page.addStyleTag({ content: 'body { margin: 0 } .thm_link { animation: none !important }' });
    const clip = await page.locator('#thm_badge').evaluate(async (badge) => {
      const elements = [badge, ...badge.querySelectorAll('*')];
      const backgrounds = elements.flatMap((el) => {
        const match = getComputedStyle(el).backgroundImage.match(/^url\("(.+)"\)$/);
        if (!match) return [];
        const img = new Image();
        img.src = match[1];
        return [img];
      });
      await Promise.all([...badge.querySelectorAll('img'), ...backgrounds].map((img) => img.decode()));
      const fonts = await document.fonts.load('12px Roboto');
      if (!fonts.length) throw new Error('Badge font was not loaded.');
      await document.fonts.ready;
      const bounds = elements.map((el) => el.getBoundingClientRect()).filter((rect) => rect.width && rect.height);
      const x = Math.max(0, Math.floor(Math.min(...bounds.map((rect) => rect.left))) - 2);
      const y = Math.max(0, Math.floor(Math.min(...bounds.map((rect) => rect.top))) - 2);
      const width = Math.ceil(Math.max(...bounds.map((rect) => rect.right))) + 2 - x;
      const height = Math.ceil(Math.max(...bounds.map((rect) => rect.bottom))) + 2 - y;
      return { x, y, width, height };
    });
    return await page.screenshot({ clip, omitBackground: true, animations: 'disabled' });
  } finally {
    await browser.close();
  }
}

async function main() {
  const htmlPath = resolve(__dirname, '../index.html');
  const pngPath = resolve(__dirname, '../assets/tryhackme-badge.png');
  const stats = badgeStats({
    level: process.env.BADGE_LEVEL,
    league: process.env.BADGE_LEAGUE,
    rooms: process.env.BADGE_ROOMS,
    badges: process.env.BADGE_BADGES,
  });
  const html = await readFile(htmlPath, 'utf8');
  const nextHtml = updateHtml(html, stats);
  if (html === nextHtml) {
    console.log('TryHackMe stats are unchanged.');
    return;
  }
  const image = await renderBadge(nextHtml);
  await writeFile(pngPath, image);
  await writeFile(htmlPath, nextHtml);
  console.log('Updated the TryHackMe badge HTML and PNG.');
}

module.exports = { badgeStats, renderBadge, updateHtml };

if (require.main === module) main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

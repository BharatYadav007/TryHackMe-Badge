const { readFile, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const username = 'BharatYadav007';
const profileUrl = new URL('https://tryhackme.com/api/v2/public-profile');
profileUrl.searchParams.set('username', username);
const levels = [
  'NEOPHYTE', 'APPRENTICE', 'PATHFINDER', 'SEEKER', 'VISIONARY', 'VOYAGER',
  'ADEPT', 'HACKER', 'MAGE', 'WIZARD', 'MASTER', 'GURU', 'LEGEND', 'GUARDIAN',
  'TITAN', 'SAGE', 'VANGUARD', 'SHOGUN', 'ASCENDED', 'MYTHIC', 'GRANDMASTER',
];

function badgeStats({ data } = {}) {
  if (!data || data.username !== username || data.isPrivateProfile) {
    throw new Error('No matching public TryHackMe profile in the response.');
  }
  const { level, totalPoints: points, completedRoomsNumber: rooms, badgesNumber: badges } = data;
  const stats = { level, points, rooms, badges };
  for (const [key, value] of Object.entries(stats)) {
    if (!Number.isSafeInteger(value) || value < (key === 'level' ? 1 : 0)) {
      throw new Error(`Missing or invalid profile field: ${key}.`);
    }
  }
  const title = levels[level - 1];
  return { ...stats, level: `[0x${level.toString(16).toUpperCase()}]${title ? `[${title}]` : ''}` };
}

async function loadProfile(fetchProfile = fetch) {
  const response = await fetchProfile(profileUrl, {
    headers: { accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`TryHackMe profile returned HTTP ${response.status}; the existing badge was not changed.`);
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('TryHackMe did not return profile JSON.');
  }
  return badgeStats(await response.json());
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
  const stats = await loadProfile();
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

module.exports = { badgeStats, loadProfile, renderBadge, updateHtml };

if (require.main === module) main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

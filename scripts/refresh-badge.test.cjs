const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { badgeStats, loadProfile, updateHtml, renderBadge } = require('./refresh-badge.cjs');

const profile = {
  data: { username: 'BharatYadav007', level: 5, totalPoints: 1600, completedRoomsNumber: 35, badgesNumber: 70 },
};

test('maps TryHackMe profile fields and preserves the badge layout', async () => {
  const html = await readFile(resolve(__dirname, '../index.html'), 'utf8');
  const stats = await loadProfile(async (url) => {
    assert.equal(url.searchParams.get('username'), profile.data.username);
    return Response.json(profile);
  });
  assert.deepEqual(stats, { level: '[0x5][VISIONARY]', points: 1600, rooms: 35, badges: 70 });
  const updated = updateHtml(html, stats);
  assert.match(updated, /data-stat="level">\[0x5\]\[VISIONARY\]</);
  assert.match(updated, /title="Points">1600</);
  assert.match(updated, /title="Completed rooms">35</);
  assert.match(updated, /title="Earned badges">70</);
  assert.equal(updateHtml(updated, stats), updated);
});

test('rejects blocked, private, and incomplete profile responses', async () => {
  await assert.rejects(loadProfile(async () => new Response('challenge', { status: 429 })), /HTTP 429/);
  await assert.rejects(loadProfile(async () => new Response('<html>')), /did not return profile JSON/);
  assert.throws(() => badgeStats({ data: { ...profile.data, isPrivateProfile: true } }), /No matching public/);
  assert.throws(() => badgeStats({ data: { ...profile.data, badgesNumber: undefined } }), /invalid profile field: badges/);
});

test('renders the updated badge as a transparent 2x PNG', { skip: process.env.TEST_RENDER !== '1' }, async () => {
  const html = await readFile(resolve(__dirname, '../index.html'), 'utf8');
  const png = await renderBadge(updateHtml(html, badgeStats(profile)));
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 498);
  assert.equal(png.readUInt32BE(20), 120);
  assert.equal(png[25], 6);
});

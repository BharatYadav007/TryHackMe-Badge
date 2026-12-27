const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { badgeStats, updateHtml, renderBadge } = require('./refresh-badge.cjs');

const profile = { level: '21', league: 'Diamond', rooms: '99', badges: '99' };

test('maps TryHackMe profile fields and preserves the badge layout', async () => {
  const html = await readFile(resolve(__dirname, '../index.html'), 'utf8');
  const stats = badgeStats(profile);
  assert.deepEqual(stats, { level: '[0x15][GRANDMASTER]', league: 'Diamond', rooms: 99, badges: 99 });
  const updated = updateHtml(html, stats);
  assert.match(updated, /data-stat="level">\[0x15\]\[GRANDMASTER\]</);
  assert.match(updated, /title="Highest league">Diamond</);
  assert.match(updated, /title="Completed rooms">99</);
  assert.match(updated, /title="Earned badges">99</);
  const changedLeague = updateHtml(updated, badgeStats({ ...profile, league: ' sapphire ' }));
  assert.match(changedLeague, /title="Highest league">Sapphire</);
  assert.equal(updateHtml(updated, stats), updated);
});

test('accepts zero counts and rejects missing or invalid inputs', () => {
  assert.equal(badgeStats({ ...profile, badges: '0' }).badges, 0);
  assert.throws(() => badgeStats({ ...profile, level: '0' }), /whole number for level/);
  assert.throws(() => badgeStats({ ...profile, rooms: '2.5' }), /whole number for rooms/);
  assert.throws(() => badgeStats({ ...profile, badges: '' }), /whole number for badges/);
  assert.throws(() => badgeStats({ ...profile, league: undefined }), /Choose a highest league/);
  assert.throws(() => badgeStats({ ...profile, league: 'Emerald' }), /Choose a highest league/);
});

test('renders the updated badge as a transparent 2x PNG', { skip: process.env.TEST_RENDER !== '1' }, async () => {
  const html = await readFile(resolve(__dirname, '../index.html'), 'utf8');
  const png = await renderBadge(updateHtml(html, badgeStats(profile)));
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 546);
  assert.equal(png.readUInt32BE(20), 120);
  assert.equal(png[25], 6);
});

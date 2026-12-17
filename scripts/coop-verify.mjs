/**
 * Verify Solo + Create/Join lobby + two tabs in same room (presence + pose).
 * Saves screenshots under /opt/cursor/artifacts.
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = '/opt/cursor/artifacts';
const base = 'http://127.0.0.1:5199';

// Reuse an already-running dev server on 5199 when present.
let vite = null;
try {
  const r = await fetch(base);
  if (!r.ok) throw new Error('bad');
} catch {
  vite = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5199'], {
    cwd: root,
    stdio: 'pipe',
    shell: true,
  });
  await sleep(2800);
}

const browser = await chromium.launch();
const results = { solo: false, roomScreen: false, twoTabs: false, leave: false, errors: [] };

async function finishCreator(page, name) {
  // Creator: accessory field is last; press Enter to start name? Navigate to accessory then confirm.
  // Fields: name, skin, hairStyle, hairColor, top, pants, accessory — confirm on accessory saves.
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowDown');
    await sleep(40);
  }
  // Optionally set name via first field — skip; press Enter on accessory
  await page.keyboard.press('Enter');
  await sleep(400);
}

try {
  // --- Solo still works ---
  {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
    await page.goto(base, { waitUntil: 'networkidle' });
    await sleep(400);
    // Title menu: Solo is first — Enter
    await page.keyboard.press('Enter');
    await sleep(300);
    await finishCreator(page);
    // Story -> Enter
    await page.keyboard.press('Enter');
    await sleep(300);
    // Level intro -> Enter
    await page.keyboard.press('Enter');
    await sleep(400);
    await page.keyboard.down('KeyW');
    await sleep(800);
    await page.keyboard.up('KeyW');
    await page.screenshot({ path: `${outDir}/vent-coop-solo.png` });
    results.solo = true;
    await page.close();
  }

  // --- Host creates room ---
  const host = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await host.goto(base, { waitUntil: 'networkidle' });
  await sleep(400);
  await host.keyboard.press('ArrowDown'); // Create Room
  await sleep(80);
  await host.keyboard.press('Enter');
  await sleep(300);
  await finishCreator(host);
  // Wait for lobby
  await sleep(2500);
  await host.screenshot({ path: `${outDir}/vent-coop-lobby-host.png` });
  results.roomScreen = true;

  // Read room code from page via evaluating canvas is hard — expose via window for tests
  const roomCode = await host.evaluate(() => window.__VC_ROOM_CODE || '');
  if (!roomCode) {
    results.errors.push('No room code exposed on host (window.__VC_ROOM_CODE)');
  }

  // --- Guest joins ---
  const guest = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await guest.goto(base, { waitUntil: 'networkidle' });
  await sleep(400);
  await guest.keyboard.press('ArrowDown');
  await sleep(50);
  await guest.keyboard.press('ArrowDown'); // Join Room
  await sleep(50);
  await guest.keyboard.press('Enter');
  await sleep(300);
  await finishCreator(guest);
  await sleep(400);
  if (roomCode) {
    for (const ch of roomCode) {
      await guest.keyboard.type(ch);
      await sleep(40);
    }
    await guest.keyboard.press('Enter');
    await sleep(2500);
  }

  await host.screenshot({ path: `${outDir}/vent-coop-lobby-two.png` });
  await guest.screenshot({ path: `${outDir}/vent-coop-lobby-guest.png` });

  const hostCount = await host.evaluate(() => window.__VC_PRESENCE_COUNT || 0);
  const guestCount = await guest.evaluate(() => window.__VC_PRESENCE_COUNT || 0);
  if (hostCount >= 2 && guestCount >= 2) {
    results.twoTabs = true;
  } else {
    results.errors.push(`Presence counts host=${hostCount} guest=${guestCount}`);
  }

  // Host starts crawl
  await host.keyboard.press('Enter');
  await sleep(500);
  await host.keyboard.press('Enter'); // story
  await sleep(400);
  await host.keyboard.press('Enter'); // intro
  await sleep(500);
  // Guest should follow start — press through story/intro if needed
  await guest.keyboard.press('Enter');
  await sleep(400);
  await guest.keyboard.press('Enter');
  await sleep(600);

  // Move host so guest can see remote sprite
  await host.keyboard.down('KeyW');
  await sleep(1200);
  await host.keyboard.up('KeyW');
  await guest.keyboard.down('KeyD');
  await sleep(400);
  await guest.keyboard.up('KeyD');
  await sleep(800);

  await host.screenshot({ path: `${outDir}/vent-coop-play-host.png` });
  await guest.screenshot({ path: `${outDir}/vent-coop-play-guest.png` });

  const peerCountGuest = await guest.evaluate(() => window.__VC_PEER_COUNT || 0);
  const peerCountHost = await host.evaluate(() => window.__VC_PEER_COUNT || 0);
  if (peerCountGuest < 1 || peerCountHost < 1) {
    results.errors.push(`Peer counts host=${peerCountHost} guest=${peerCountGuest}`);
  } else {
    results.twoTabs = true;
  }

  // Leave guest — presence should drop
  await guest.close();
  await sleep(1500);
  const afterLeave = await host.evaluate(() => window.__VC_PRESENCE_COUNT || 0);
  if (afterLeave <= 1) results.leave = true;
  else results.errors.push(`After leave presence=${afterLeave}`);

  await host.screenshot({ path: `${outDir}/vent-coop-after-leave.png` });
  await host.close();
} catch (e) {
  results.errors.push(String(e));
}

await browser.close();
if (vite) vite.kill('SIGTERM');
console.log(JSON.stringify(results, null, 2));
if (results.errors.length) process.exitCode = 1;

/**
 * Capture room menu + two players visible in the vents.
 */
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium } from 'playwright';

const outDir = '/opt/cursor/artifacts';
const base = 'http://127.0.0.1:5199';

async function finishCreator(page) {
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('ArrowDown');
    await sleep(40);
  }
  await page.keyboard.press('Enter');
  await sleep(350);
}

async function waitMode(page, mode, ms = 8000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const m = await page.evaluate(() => window.__VC_MODE);
    if (m === mode) return true;
    await sleep(100);
  }
  return false;
}

const browser = await chromium.launch();

// Title with menu
{
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await page.goto(base, { waitUntil: 'networkidle' });
  await sleep(400);
  await page.screenshot({ path: `${outDir}/vent-coop-title-menu.png` });
  await page.close();
}

const host = await browser.newPage({ viewport: { width: 960, height: 600 } });
const guest = await browser.newPage({ viewport: { width: 960, height: 600 } });

await host.goto(base, { waitUntil: 'networkidle' });
await sleep(300);
await host.keyboard.press('ArrowDown');
await sleep(60);
await host.keyboard.press('Enter');
await waitMode(host, 'creator');
await finishCreator(host);
await waitMode(host, 'lobby');
await sleep(400);

const code = await host.evaluate(() => window.__VC_ROOM_CODE);
console.log('room', code);

await guest.goto(base, { waitUntil: 'networkidle' });
await sleep(300);
await guest.keyboard.press('ArrowDown');
await sleep(40);
await guest.keyboard.press('ArrowDown');
await sleep(40);
await guest.keyboard.press('Enter');
await waitMode(guest, 'creator');
await finishCreator(guest);
await waitMode(guest, 'join');
for (const ch of code) {
  await guest.keyboard.type(ch);
  await sleep(30);
}
await guest.keyboard.press('Enter');
await waitMode(guest, 'lobby');
await sleep(800);

await host.screenshot({ path: `${outDir}/vent-coop-room-screen.png` });
await guest.screenshot({ path: `${outDir}/vent-coop-room-guest.png` });

// Start game
await host.keyboard.press('Enter'); // start
await waitMode(host, 'story');
await host.keyboard.press('Enter');
await waitMode(host, 'level_intro');
await host.keyboard.press('Enter');
await waitMode(host, 'play');

await sleep(600);
await guest.keyboard.press('Enter');
await sleep(400);
await guest.keyboard.press('Enter');
await waitMode(guest, 'play');
await sleep(500);

// Host walks ahead so guest (same facing) sees their billboard down the vent.
await guest.keyboard.down('KeyA');
await sleep(250);
await guest.keyboard.up('KeyA');
await host.keyboard.down('KeyW');
await sleep(1100);
await host.keyboard.up('KeyW');
await sleep(700);

console.log(
  'peers',
  await host.evaluate(() => ({ peers: window.__VC_PEER_COUNT, mode: window.__VC_MODE })),
  await guest.evaluate(() => ({ peers: window.__VC_PEER_COUNT, mode: window.__VC_MODE })),
);

await guest.screenshot({ path: `${outDir}/vent-coop-two-in-vents.png` });
await host.screenshot({ path: `${outDir}/vent-coop-host-view.png` });

await browser.close();
console.log('shots saved');

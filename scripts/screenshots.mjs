import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = '/opt/cursor/artifacts';
const base = 'http://127.0.0.1:5199';

const vite = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', '5199'], {
  cwd: root,
  stdio: 'pipe',
  shell: true,
});

await sleep(2500);

const browser = await chromium.launch();

async function shot(url, file) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await page.goto(url, { waitUntil: 'networkidle' });
  await sleep(500);
  await page.screenshot({ path: `${outDir}/${file}` });
  await page.close();
}

await shot(base, 'vent-crawler-title.png');
await shot(`${base}/?creator=a`, 'vent-crawler-creator-1.png');
await shot(`${base}/?creator=b`, 'vent-crawler-creator-2.png');
await shot(`${base}/?creator=c`, 'vent-crawler-creator-3.png');

{
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await page.goto(`${base}/?shots=1`, { waitUntil: 'networkidle' });
  await sleep(600);
  await page.keyboard.down('KeyW');
  await sleep(1000);
  await page.keyboard.up('KeyW');
  await sleep(300);
  await page.screenshot({ path: `${outDir}/vent-crawler-gameplay.png` });
  await page.close();
}

await browser.close();
vite.kill('SIGTERM');
console.log('Screenshots saved to', outDir);
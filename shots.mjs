// Pocket Strikers — screenshot capture for the entry's screenshots/.
// Renders each staged scene (?shot=) in headless Chrome and saves a
// JPEG. Run: node shots.mjs. Not part of the hand-in.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';
import puppeteer from '/home/hatch/workspace/money-task-03/tools/node_modules/puppeteer/lib/puppeteer/puppeteer.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = join(here, 'game');
const outDir = join(here, 'screenshots');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const SHOTS = [
  ['1-title.jpg', 'start'],
  ['2-play.jpg', 'play'],
  ['3-goal.jpg', 'goal'],
  ['4-fulltime.jpg', 'end'],
];

function findChrome() {
  const base = '/home/hatch/.cache/puppeteer/chrome';
  for (const version of readdirSync(base)) {
    const candidate = join(base, version, 'chrome-linux64', 'chrome');
    return candidate;
  }
  throw new Error('no puppeteer chrome found');
}

async function main() {
  const server = createServer(async (req, res) => {
    const path = req.url === '/' ? '/index.html' : (req.url ?? '/').split('?')[0];
    try {
      const body = await readFile(join(gameRoot, path));
      res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
  });
  try {
    await mkdir(outDir, { recursive: true });
    for (const [file, shot] of SHOTS) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
      const errors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(String(err)));
      await page.goto(`http://127.0.0.1:${port}/index.html?shot=${shot}&seed=7`, {
        waitUntil: 'networkidle0',
        timeout: 20000,
      });
      await page.waitForFunction('window.__shotReady === true', { timeout: 10000 });
      await new Promise((r) => setTimeout(r, 120));
      const target = join(outDir, file);
      await page.screenshot({ path: target, type: 'jpeg', quality: 82 });
      const size = (await stat(target)).size;
      console.log(`${file}: ${size} bytes, console errors: ${errors.length}`);
      if (errors.length > 0) {
        for (const e of errors) console.error(`  console: ${e}`);
        process.exitCode = 1;
      }
      if (size > 262144) {
        console.error(`  OVER 256KiB cap: ${size}`);
        process.exitCode = 1;
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

await main();

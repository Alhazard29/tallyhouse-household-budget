// Opens every page at a desktop and a phone size, saves a picture of each to a folder for looking over,
// and reports console problems and sideways overflow: node tools/look-over.mjs [folder]

import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { startServer } from './serve.mjs';
import { launchChrome, openTab } from './chrome-driver.mjs';

export const CHROME = process.env.CHROME_PATH || join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
export const ROUTES = ['/', '/plan', '/spending', '/bills', '/goals', '/debts', '/calculators', '/guide', '/book'];
export const SIZES = [['desktop', 1280, 800, false], ['phone', 400, 860, true]];

if (process.argv[1].endsWith('look-over.mjs')) {
  const folder = process.argv[2] || '/tmp/tallyhouse-look';
  mkdirSync(folder, { recursive: true });
  const server = await startServer(8091);
  const chrome = await launchChrome(CHROME);
  const tab = await openTab(chrome.socketUrl);
  for (const [name, width, height, mobile] of SIZES) {
    await tab.resize(width, height, mobile);
    for (const route of ROUTES) {
      await tab.goto(`http://127.0.0.1:8091/#${route}`);
      await tab.evaluate('location.reload()');
      await new Promise((resolve) => setTimeout(resolve, 500));
      const overflow = await tab.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
      const tall = await tab.evaluate('document.documentElement.scrollHeight');
      console.log(`${name} ${route}: height ${tall}, sideways overflow ${overflow}`);
      await tab.resize(width, Math.min(tall, 4000), mobile);
      await tab.screenshot(join(folder, `${name}${route === '/' ? '-overview' : route.replace('/', '-')}.png`));
      await tab.resize(width, height, mobile);
    }
  }
  console.log(tab.problems.length ? tab.problems.join('\n') : 'no console problems, no outside requests');
  tab.close();
  chrome.child.kill();
  server.close();
}

// Takes the four screenshots handed in with the site, from the running site in headless Chrome, unedited:
// node tools/take-screenshots.mjs

import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
import { launchChrome, openTab } from './chrome-driver.mjs';
import { CHROME } from './look-over.mjs';

const folder = join(dirname(fileURLToPath(import.meta.url)), '..', 'screenshots');
const SHOTS = [
  ['1-overview.png', '/', 1280, 800, false],
  ['2-monthly-plan.png', '/plan', 1280, 800, false],
  ['3-debt-payoff.png', '/debts', 1280, 800, false],
  ['4-phone-bill-calendar.png', '/bills', 400, 860, true],
];

mkdirSync(folder, { recursive: true });
const server = await startServer(8094);
const chrome = await launchChrome(CHROME, 9336);
const tab = await openTab(chrome.socketUrl);
for (const [name, route, width, height, mobile] of SHOTS) {
  await tab.resize(width, height, mobile);
  await tab.goto(`http://127.0.0.1:8094/#${route}`);
  await tab.evaluate('localStorage.clear(); location.reload()');
  await new Promise((resolve) => setTimeout(resolve, 700));
  const file = join(folder, name);
  await tab.screenshot(file);
  console.log(`${name}: ${width}x${height}, ${statSync(file).size} bytes`);
}
console.log(tab.problems.length ? tab.problems.join('\n') : 'no console problems');
tab.close();
chrome.child.kill();
server.close();

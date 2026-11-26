// Names the elements that stick out past the right edge at a phone's width: node tools/find-overflow.mjs /bills

import { startServer } from './serve.mjs';
import { launchChrome, openTab } from './chrome-driver.mjs';
import { CHROME } from './look-over.mjs';

const route = process.argv[2] || '/';
const server = await startServer(8092);
const chrome = await launchChrome(CHROME, 9334);
const tab = await openTab(chrome.socketUrl);
await tab.resize(400, 860, true);
await tab.goto(`http://127.0.0.1:8092/#${route}`);
const found = await tab.evaluate(`(() => {
  const edge = document.documentElement.clientWidth;
  const inScroller = (el) => Boolean(el.closest('.scroll, .mainnav'));
  return [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > edge + 1 && !inScroller(el))
    .slice(0, 12).map((el) => el.tagName + '.' + el.className + ' right=' + Math.round(el.getBoundingClientRect().right));
})()`);
console.log(found.length ? found.join('\n') : 'nothing sticks out');
tab.close();
chrome.child.kill();
server.close();

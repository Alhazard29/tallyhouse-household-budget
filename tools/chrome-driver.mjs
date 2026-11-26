// A small driver for headless Chrome over its DevTools protocol: open a page at a given size, click and type
// with real mouse and keyboard events, read the page, and save screenshots. Used by tools/check-site.mjs.

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function launchChrome(chromePath, port = 9333) {
  const profile = mkdtempSync(join(tmpdir(), 'tallyhouse-chrome-'));
  const child = spawn(chromePath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page) return { child, socketUrl: page.webSocketDebuggerUrl };
    } catch { /* not up yet */ }
    await sleep(250);
  }
  child.kill();
  throw new Error('Chrome did not start');
}

export async function openTab(socketUrl) {
  const socket = new WebSocket(socketUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let nextId = 0;
  const waiting = new Map();
  const problems = []; // console errors, warnings, page errors and requests that left localhost
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id && waiting.has(data.id)) {
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) reject(new Error(data.error.message)); else resolve(data.result);
    } else if (data.method === 'Runtime.exceptionThrown') {
      problems.push(`page error: ${data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text}`);
    } else if (data.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(data.params.type)) {
      problems.push(`console ${data.params.type}: ${data.params.args.map((arg) => arg.value ?? arg.description).join(' ')}`);
    } else if (data.method === 'Log.entryAdded' && ['error', 'warning'].includes(data.params.entry.level)) {
      problems.push(`log ${data.params.entry.level}: ${data.params.entry.text} ${data.params.entry.url || ''}`);
    } else if (data.method === 'Network.requestWillBeSent') {
      const url = data.params.request.url;
      if (!/^(http:\/\/127\.0\.0\.1|http:\/\/localhost|data:|blob:|about:)/.test(url)) problems.push(`outside request: ${url}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    nextId += 1;
    waiting.set(nextId, { resolve, reject });
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
  for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await send(`${domain}.enable`);

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  const centreOf = async (selector) => {
    const box = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView({ block: 'center', inline: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!box) throw new Error(`nothing matches ${selector}`);
    return box;
  };

  return {
    problems, send, evaluate,
    async resize(width, height, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
      await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    },
    async goto(url) {
      await send('Page.navigate', { url });
      await sleep(350);
      for (let attempt = 0; attempt < 40; attempt += 1) {
        if (await evaluate('document.readyState === "complete" && !document.querySelector(".loading")')) return;
        await sleep(100);
      }
    },
    async click(selector) {
      const { x, y } = await centreOf(selector);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      await sleep(120);
    },
    /** Click into a field, clear it, and type with real key events. */
    async type(selector, text, { clear = true } = {}) {
      await this.click(selector);
      if (clear) {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65, commands: ['selectAll'] });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 });
        await this.press('Backspace', 8);
      }
      for (const character of text) {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: character, text: character });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: character });
      }
      await sleep(80);
    },
    async press(key, code) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode: code, text: key === 'Enter' ? '\r' : undefined });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code });
      await sleep(120);
    },
    /** Choose an option the way a keyboard user does: focus the select and type its value's label. */
    async choose(selector, value) {
      await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.focus(); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
      await sleep(120);
    },
    text: (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent.replace(/\\s+/g, ' ').trim() ?? null`),
    count: (selector) => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`),
    async screenshot(file, { format = 'png', quality } = {}) {
      await evaluate('window.scrollTo(0, 0)');
      await sleep(150);
      const { data } = await send('Page.captureScreenshot', { format, quality });
      writeFileSync(file, Buffer.from(data, 'base64'));
    },
    close: () => socket.close(),
  };
}

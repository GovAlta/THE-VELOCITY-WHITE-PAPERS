/* chrome.mjs — find a local Chrome/Chromium for the puppeteer-core QA scripts.
   Order: $CHROME_PATH, Windows Chrome/Edge, Linux system installs, then the
   newest Playwright-cached Chromium (the SHELL sandbox, where snap Chromium
   cannot be launched by a background service). */

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export function findChrome() {
  const fixed = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = fixed.find(p => existsSync(p));
  if (found) return found;
  const pw = join(homedir(), '.cache/ms-playwright');
  if (!existsSync(pw)) return null;
  const builds = readdirSync(pw).filter(d => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const d of builds) {
    const p = join(pw, d, 'chrome-linux64/chrome');
    if (existsSync(p)) return p;
  }
  return null;
}

/* Ubuntu 23.10+ blocks Chromium's user-namespace sandbox for unprivileged
   processes, so on Linux the QA scripts (which only load localhost) launch
   without it. */
export const CHROME_ARGS = process.platform === 'linux' ? ['--no-sandbox'] : [];

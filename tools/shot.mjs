// Dev helper: node tools/shot.mjs <outdir> <script.js>  (the script gets {page, shot, wait})
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [,, out, script, size = '1440x900', dpr = '1'] = process.argv; const [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage({ viewport: { width, height }, deviceScaleFactor: +dpr });
page.on('console', m => { const s = m.text(); if (!/GPU stall|AudioContext/.test(s)) console.log('[page]', s.slice(0, 1500)); }); page.on('pageerror', e => console.log('[error]', e.message, (e.stack || '').slice(0, 600)));
await page.goto(pathToFileURL(resolve('Hush, Bear.html')).href + '?test');
await page.waitForFunction('window.ready', null, { timeout: 60000 }).catch(() => console.log('not ready'));
const wait = ms => page.waitForTimeout(ms), shot = n => page.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88 });
try { await (await import(pathToFileURL(resolve(script)).href)).default({ page, shot, wait }); } finally { await b.close(); }

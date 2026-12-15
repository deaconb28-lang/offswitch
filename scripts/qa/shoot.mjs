// Renders OffSwitch screens in Chromium for visual QA.
// Usage: node scripts/qa/shoot.mjs <outDir> <scenario...>   (scenarios defined below; "all" runs every one)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const BASE = process.env.QA_URL ?? 'http://localhost:8081';
const SIZES = { se: { width: 375, height: 667 }, pro: { width: 393, height: 852 }, max: { width: 430, height: 932 } };

const routine = { bedtime: 1380, wake: 420, nights: [0, 1, 2, 3, 4, 5, 6], windDownMinutes: 30, reminderMinutes: 30, sessionId: 'slow-exhale' };
const saved = (o = {}) => ({
  version: 1,
  onboarding: { status: 'complete', at: Date.parse('2026-11-01T12:00:00') },
  profile: { goals: ['lessScrolling'], scroll: '30to60' },
  routine,
  prefs: { haptics: true, voice: false, dimScreen: true, soundscape: 'rain', health: false },
  sessions: [],
  nights: [],
  ...o,
});

export const SCENARIOS = {
  'tonight-day': { path: '/', fixture: 'scheduled', time: '2026-12-12T19:05:00' },
  'tonight-winddown': { path: '/', fixture: 'scheduled', time: '2026-12-12T22:41:00' },
  'tonight-active': { path: '/', fixture: 'active', time: '2026-12-13T01:10:00' },
  'tonight-break': { path: '/', fixture: 'break', time: '2026-12-13T00:20:00' },
  'tonight-morning': { path: '/', fixture: 'scheduled', time: '2026-12-13T08:15:00', query: 'health=1' },
  'tonight-unauthorized': { path: '/', fixture: 'unauthorized', time: '2026-12-12T19:05:00' },
  'tonight-failed': { path: '/', fixture: 'failed', time: '2026-12-12T19:05:00' },
  'tonight-unavailable': { path: '/', fixture: null, time: '2026-12-12T19:05:00' },
  reset: { path: '/reset', fixture: 'scheduled', time: '2026-12-12T21:05:00', query: 'premium=1', fullPage: true },
  'reset-free': { path: '/reset', fixture: 'scheduled', time: '2026-12-12T21:05:00' },
  progress: { path: '/progress', fixture: 'scheduled', time: '2026-12-13T09:15:00', query: 'premium=1&health=1', fullPage: true },
  'progress-empty': { path: '/progress', fixture: 'scheduled', time: '2026-12-13T09:15:00', query: 'history=0' },
  'session-prepare': { path: '/session/slow-exhale', fixture: 'scheduled', time: '2026-12-12T22:40:00', wait: 1200 },
  'session-inhale': { path: '/session/slow-exhale', fixture: 'scheduled', time: '2026-12-12T22:40:00', wait: 5600 },
  'session-exhale': { path: '/session/slow-exhale', fixture: 'scheduled', time: '2026-12-12T22:40:00', wait: 9800 },
  'session-scan': { path: '/session/body-scan', fixture: 'scheduled', time: '2026-12-12T22:40:00', query: 'premium=1', wait: 6000 },
  sound: { path: '/sound/rain', fixture: 'scheduled', time: '2026-12-12T22:40:00' },
  settings: { path: '/settings', fixture: 'scheduled', time: '2026-12-12T21:05:00', query: 'premium=1&health=1', tall: true },
  schedule: { path: '/schedule', fixture: 'scheduled', time: '2026-12-12T21:05:00', tall: true },
  paywall: { path: '/paywall', fixture: 'scheduled', time: '2026-12-12T21:05:00', tall: true },
  'paywall-web': { path: '/paywall', fixture: null, time: '2026-12-12T21:05:00' },
  help: { path: '/help', fixture: 'scheduled', time: '2026-12-12T21:05:00' },
  onboarding: {
    path: '/',
    fixture: 'unauthorized',
    time: '2026-12-12T20:00:00',
    state: null,
    steps: [
      async (page, snap) => {
        const next = () => page.getByTestId('onboarding-continue').click();
        const pause = () => page.waitForTimeout(700);
        await snap('01-welcome'); await next(); await pause();
        await page.getByLabel('First name').fill('Sam'); await pause();
        await snap('02-name'); await next(); await pause();
        await page.getByText('I scroll when I should be sleeping').click(); await page.getByText("My mind won't switch off").click(); await pause();
        await snap('03-goals'); await next(); await pause();
        await page.getByLabel('More than an hour').click(); await pause();
        await snap('04-scroll'); await next(); await page.waitForTimeout(900);
        await snap('05-math'); await page.waitForTimeout(2200);
        await snap('06-news'); await next(); await pause();
        await snap('07-insight'); await next(); await pause();
        await snap('08-goodnews'); await next(); await pause();
        await snap('09-bedtime'); await next(); await pause();
        await snap('10-wake'); await next(); await pause();
        await snap('11-nights'); await next(); await page.waitForTimeout(3600);
        await snap('12-screentime'); await next(); await pause();
        await snap('13-screentime-on'); await next(); await pause();
        await snap('14-apps'); await next(); await pause();
        await snap('15-apps-chosen'); await next(); await pause();
        await snap('16-reminders'); await page.getByText('Not now').click(); await pause();
        await snap('17-plan');
        const box = await page.getByTestId('hold-commit').boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(700);
        await snap('18-holding'); await page.waitForTimeout(1100); await page.mouse.up(); await page.waitForTimeout(1500);
        await snap('19-paywall'); await page.getByText('Not now').click(); await page.waitForTimeout(2500);
        await snap('20-after');
        await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
        await snap('21-relaunch');
      },
    ],
  },
};

async function shoot(browser, out, name, s, sizeName) {
  const viewport = s.tall ? { ...SIZES[sizeName], height: 1500 } : SIZES[sizeName];
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, timezoneId: 'America/New_York', colorScheme: 'dark', reducedMotion: s.reducedMotion ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.clock.install({ time: new Date(/[+-]\d\d:\d\d$|Z$/.test(s.time) ? s.time : `${s.time}-05:00`) });
  if (s.state !== null) await page.addInitScript((state) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('offswitch.state.v1', JSON.stringify(state));
      sessionStorage.setItem('seeded', '1');
    }
  }, s.state === undefined ? saved() : s.state);
  const q = [s.fixture && `fixture=${s.fixture}`, s.query].filter(Boolean).join('&');
  await page.goto(`${BASE}${s.path}${q ? `?${q}` : ''}`, { waitUntil: 'networkidle', timeout: 120_000 });
  await page.waitForTimeout(s.wait ?? 2500);
  const snap = (label) => page.screenshot({ path: `${out}/${name}-${label}-${sizeName}.png` });
  if (s.steps) for (const step of s.steps) await step(page, snap);
  const file = `${out}/${name}-${sizeName}.png`;
  await page.screenshot({ path: file, fullPage: !!s.fullPage });
  await context.close();
  return { file, errors };
}

const [out = 'qa-shots', ...names] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const list = names.includes('all') || names.length === 0 ? Object.keys(SCENARIOS) : names;
const browser = await chromium.launch();
for (const raw of list) {
  const [name, size = 'pro'] = raw.split('@');
  const s = SCENARIOS[name];
  if (!s) throw new Error(`Unknown scenario ${name}`);
  const { file, errors } = await shoot(browser, out, name, s, size);
  console.log(file, errors.length ? `ERRORS: ${errors.slice(0, 3).join(' | ')}` : 'ok');
}
await browser.close();

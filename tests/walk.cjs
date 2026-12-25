// Run against a build made with --define:DEBUG=true.
const { chromium } = require('./browser.cjs');
const {alone}=require('./menu.cjs');
const path = require('node:path');

async function walk() {
  const browser = await chromium.launch({
    headless: true, timeout:55000,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const errors = [];
  const fail = message => {
    errors.push(message);
    console.error(message);
  };
  try {
    // A fresh context has no saved progress, cookies or local storage.
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', err => fail(err.stack || err.message));
    page.on('crash', () => fail('Page crashed'));
    page.on('requestfailed', req => fail(`${req.failure()?.errorText} ${req.url()}`));
    page.on('response', res => {
      if (res.status() >= 400) fail(`HTTP ${res.status()} ${res.url()}`);
    });
    page.on('console', message => {
      const text = message.text();
      const glError = /webgl.*(error|invalid|failed|context lost)|GL_(INVALID|OUT_OF_MEMORY|CONTEXT_LOST)/i;
      if (message.type() === 'error' || glError.test(text)) fail(text);
      else console.log(`[${message.type()}] ${text}`);
    });

    await page.goto('http://127.0.0.1:4175/',{waitUntil:'commit',timeout:65000});
    await alone(page,'start','click');
    const result = await page.evaluate(() => {
      const api = window.liliTest;
      if (!api) throw new Error('Missing window.liliTest. Rebuild with --define:DEBUG=true.');
      const hz = 60, limit = 180 * hz;
      const pickups = [];
      let frame = 0, state = api.status(), route = [], index = 0;
      let lastProgress = 0, best = Infinity;
      function problem(reason) {
        throw new Error(reason + ' ' + JSON.stringify({
          frame, state, position: api.position(), target: route[index], pickups
        }));
      }
      if (state.mode !== 'play' || state.count !== 0) problem('Expected a fresh game.');

      // Stay in one JS task so requestAnimationFrame cannot advance another
      // simulation step while the test is steering the dog.
      while (frame < limit && state.mode === 'play') {
        const pos = api.position();
        if (![pos.x, pos.y, pos.z].every(Number.isFinite)) problem('Invalid position.');
        let nx = 0, nz = 0;
        if (state.count < 5) {
          if (index >= route.length || frame - lastProgress >= hz / 2) {
            route = api.path();
            if (!Array.isArray(route) || !route.length) throw new Error(
              'No path to bone ' + (state.count + 1) + ' from ' + JSON.stringify(pos)
            );
            index = 0;
            best = Infinity;
            lastProgress = frame;
          }
          // Skip an optional start point. Keep the final target until pickup.
          const distance = p => Math.hypot(p.x - pos.x, p.z - pos.z);
          while (index + 1 < route.length && distance(route[index]) < .09) {
            index++;
            best = Infinity;
            lastProgress = frame;
          }
          const target = route[index], d = distance(target);
          if (!Number.isFinite(d)) problem('Invalid waypoint.');
          if (d < best - .005) {
            best = d;
            lastProgress = frame;
          }
          if (d > 1e-6) {
            nx = (target.x - pos.x) / d;
            nz = (target.z - pos.z) / d;
          }
        }
        const previous = state.count;
        api.tick(1 / hz, nx, nz);
        frame++;
        state = api.status();
        if (state.count !== previous) {
          if (state.count !== previous + 1) problem('Unexpected pickup count.');
          pickups.push({ bone: state.count, room: state.room, seconds: +(frame / hz).toFixed(2) });
          route = [];
        }
      }
      if (state.count !== 5 || state.mode !== 'win') problem('Did not win in 180 seconds.');
      return { pickups, seconds: frame / hz };
    });
    console.table(result.pickups);
    const win = page.locator('#win:not([hidden])');
    await win.waitFor({ state: 'visible', timeout: 5000 });
    await page.screenshot({ path: path.join(__dirname, '../preview/win.png'), animations: 'disabled' });
    if (errors.length) throw new Error(`Detected ${errors.length} page or loading errors.`);
    console.log(`PASS · 5 bones in ${result.seconds.toFixed(2)} s · preview/win.png`);
  } finally {
    await browser.close();
  }
}

walk().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

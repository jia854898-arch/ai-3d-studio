import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: '/root/.cache/puppeteer/chrome/linux-155.0.8059.39/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('http://localhost:8000/', { waitUntil: 'networkidle2', timeout: 45000 });
await new Promise(r => setTimeout(r, 2500));

const asideInfo = await page.evaluate(() => {
  const aside = document.querySelector('aside');
  return aside ? { scrollHeight: aside.scrollHeight, clientHeight: aside.clientHeight, canScroll: aside.scrollHeight > aside.clientHeight } : null;
});

// scroll the aside (the real scroll container) down ~700px
await page.evaluate(() => { const a = document.querySelector('aside'); if (a) a.scrollBy(0, 700); });
await new Promise(r => setTimeout(r, 800));
await page.screenshot({ path: '/workspace/test-artifacts/mobile-390x844-2-scrolled.png' });

const after = await page.evaluate(() => {
  const a = document.querySelector('aside');
  const vw = window.innerWidth;
  const btn = [...document.querySelectorAll('button')].find(b => /上传标签图片|开始生成|白模|生成/.test(b.textContent || ''));
  const r = btn ? btn.getBoundingClientRect() : null;
  return { asideScrollY: a ? Math.round(a.scrollTop) : null, generateBtn: r ? { text: btn.textContent.trim().slice(0, 16), top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), inViewport: r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= vw } : null };
});
console.log(JSON.stringify({ asideInfo, after }, null, 1));
await browser.close();

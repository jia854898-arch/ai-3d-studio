import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: '/root/.cache/puppeteer/chrome/linux-155.0.8059.39/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('http://localhost:8000/', { waitUntil: 'networkidle2', timeout: 45000 });
await new Promise(r => setTimeout(r, 3000));

const info = await page.evaluate(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = el => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const cls = el => (typeof el.className === 'string' ? el.className : '').slice(0, 90);

  // main content row children (viewer vs right panel side-by-side?)
  const main = document.querySelector('.flex-1.flex.overflow-hidden') || document.querySelector('main');
  const mainChildren = main ? [...main.children].map(c => ({ tag: c.tagName.toLowerCase(), cls: cls(c), rect: rect(c), overflow: getComputedStyle(c).overflow })) : [];

  // upload panel: smallest element containing 上传 heading
  let panel = null;
  const walk = [...document.querySelectorAll('aside, section, div')];
  for (const el of walk) {
    if (/3D模型上传|模型上传|上传/.test(el.textContent || '') && el.querySelectorAll('*').length < 80) { panel = el; break; }
  }
  const panelInfo = panel ? { cls: cls(panel), rect: rect(panel), inViewport: panel.getBoundingClientRect().left < vw && panel.getBoundingClientRect().right > 0, display: getComputedStyle(panel).display } : null;

  // upload buttons visible?
  const uploadBtns = [...document.querySelectorAll('button')]
    .filter(b => /上传|选择文件|开始生成|upload/i.test(b.textContent || ''))
    .map(b => ({ text: b.textContent.trim().slice(0, 16), rect: rect(b), visibleInViewport: (() => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= vw && r.top >= 0 && r.bottom <= vh; })() }));

  // header right group visibility
  const header = document.querySelector('header');
  const headerKids = header ? [...header.children].map(c => ({ tag: c.tagName.toLowerCase(), cls: cls(c), rect: rect(c), display: getComputedStyle(c).display, visibility: getComputedStyle(c).visibility })) : [];

  // any horizontal scroll containers
  const hScrollers = [...document.querySelectorAll('body *')]
    .filter(el => el.scrollWidth > el.clientWidth + 2 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX))
    .map(el => ({ tag: el.tagName.toLowerCase(), cls: cls(el), sw: el.scrollWidth, cw: el.clientWidth }));

  // media query state
  const mq = { sm: matchMedia('(min-width: 640px)').matches, md: matchMedia('(min-width: 768px)').matches, lg: matchMedia('(min-width: 1024px)').matches, xl: matchMedia('(min-width: 1280px)').matches };

  return { vw, vh, mq, mainChildren, panelInfo, uploadBtns, headerKids, hScrollers: hScrollers.slice(0, 8) };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();

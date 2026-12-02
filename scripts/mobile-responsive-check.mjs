import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT_DIR = '/workspace/test-artifacts';
fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/root/.cache/puppeteer/chrome/linux-155.0.8059.39/chrome-linux64/chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-gl=swiftshader',
  ],
});

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('http://localhost:8000/', { waitUntil: 'networkidle2', timeout: 45000 });
await new Promise(r => setTimeout(r, 2500)); // let SPA/3D render settle

const shot1 = OUT_DIR + '/mobile-390x844-1-top.png';
await page.screenshot({ path: shot1 });

const metrics = await page.evaluate(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const docSW = document.documentElement.scrollWidth;
  const bodySW = document.body.scrollWidth;

  // elements overflowing viewport horizontally
  const overflowers = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) {
      overflowers.push({
        tag: el.tagName.toLowerCase(),
        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80),
        left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width),
      });
    }
  }

  // nav bar buttons: find header/nav
  const nav = document.querySelector('header, nav, [class*="navbar"], [class*="topbar"]');
  let navInfo = null;
  if (nav) {
    const nr = nav.getBoundingClientRect();
    const buttons = [...nav.querySelectorAll('button, a')].map(b => {
      const r = b.getBoundingClientRect();
      return { text: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 20), top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), w: Math.round(r.width), visible: r.width > 0 && r.height > 0 };
    }).filter(b => b.visible);
    const tops = new Set(buttons.map(b => Math.round(b.top / 10)));
    navInfo = {
      navRect: { top: Math.round(nr.top), left: Math.round(nr.left), right: Math.round(nr.right), bottom: Math.round(nr.bottom), height: Math.round(nr.height) },
      buttonCount: buttons.length,
      distinctRows: tops.size,
      maxRight: buttons.length ? Math.max(...buttons.map(b => b.right)) : null,
      minLeft: buttons.length ? Math.min(...buttons.map(b => b.left)) : null,
      clipped: buttons.filter(b => b.right > vw + 1 || b.left < -1),
      buttons,
    };
  }

  // right panel detection: element containing upload-related text
  const panelCandidates = [...document.querySelectorAll('aside, [class*="panel"], [class*="sidebar"], [class*="upload"], section, div')]
    .filter(el => /上传|upload|拖拽|drag/i.test(el.textContent || ''))
    .map(el => {
      const r = el.getBoundingClientRect();
      return { tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80), top: Math.round(r.top + window.scrollY), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height) };
    })
    .filter(p => p.width > 100 && p.height > 100)
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 3);

  // main layout columns: check if canvas/viewer and panel are side-by-side or stacked
  const canvas = document.querySelector('canvas');
  const canvasRect = canvas ? (({ top, left, right, width, height }) => ({ top: Math.round(top + window.scrollY), left: Math.round(left), right: Math.round(right), width: Math.round(width), height: Math.round(height) }))(canvas.getBoundingClientRect()) : null;

  // text truncation: elements with ellipsis where content overflows
  const truncated = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    const isEllipsis = cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none';
    if (isEllipsis && el.children.length === 0 && el.textContent.trim()) {
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) {
        truncated.push({ tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 40), sw: el.scrollWidth, cw: el.clientWidth });
      }
    }
  }

  return {
    vw, vh, docSW, bodySW,
    horizontalOverflow: docSW > vw,
    overflowDelta: docSW - vw,
    overflowers: overflowers.slice(0, 15),
    navInfo,
    panelCandidates,
    canvasRect,
    truncated: truncated.slice(0, 10),
    scrollHeight: document.documentElement.scrollHeight,
    hasHamburger: !!document.querySelector('[class*="menu-toggle"], [aria-label*="menu" i], button svg.lucide-menu, .lucide-menu'),
  };
});

// scroll down one viewport and take second screenshot
await page.evaluate(() => window.scrollBy(0, window.innerHeight));
await new Promise(r => setTimeout(r, 1200));
const shot2 = OUT_DIR + '/mobile-390x844-2-scrolled.png';
await page.screenshot({ path: shot2 });

const scrollPos = await page.evaluate(() => ({ y: Math.round(window.scrollY), docSW: document.documentElement.scrollWidth, vw: window.innerWidth }));

console.log(JSON.stringify({ shot1, shot2, scrollPos, metrics }, null, 1));
await browser.close();

// npm i playwright
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto('https://sweepthestrait.com/', { waitUntil: 'networkidle' });

  // Adjust these after inspecting the page
  const TILE_SELECTOR = '.tile';

  // Example: extract basic info from tiles
  async function readBoard() {
    return await page.$$eval(TILE_SELECTOR, tiles =>
      tiles.map((el, i) => ({
        index: i,
        text: el.textContent?.trim() || '',
        className: el.className,
        ariaLabel: el.getAttribute('aria-label'),
        dataState: el.getAttribute('data-state'),
      }))
    );
  }

  function inferState(tile) {
    const s = `${tile.className} ${tile.text} ${tile.ariaLabel} ${tile.dataState}`.toLowerCase();

    if (s.includes('flag')) return 'flag';
    if (s.includes('hidden') || s.includes('covered')) return 'hidden';
    if (/[1-8]/.test(tile.text)) return Number(tile.text.match(/[1-8]/)[0]);
    if (s.includes('mine')) return 'mine';
    if (s.includes('open') || s.includes('revealed')) return 'open';
    return 'unknown';
  }

  async function clickTileByIndex(index, button = 'left') {
    const tiles = await page.$$(TILE_SELECTOR);
    if (!tiles[index]) throw new Error(`No tile at index ${index}`);
    await tiles[index].click({ button });
  }

  const board = await readBoard();
  const parsed = board.map(t => ({ ...t, state: inferState(t) }));
  console.log(parsed.slice(0, 20));

  // Dummy move example:
  // await clickTileByIndex(0, 'left');

  // Keep browser open for inspection
  // await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
const assert = require('node:assert/strict');
const path = require('node:path');
const go = require('./go.cjs');

go(async (page, snap) => {
  const key = 'pixel-atlas.provinces.1';
  const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const click = action => page.locator('[data-act="' + action + '"]').click();
  async function reload() {
    await page.reload();
    await page.waitForSelector('#load', {state:'hidden'});
  }
  async function layouts(view) {
    for (const [width, height] of [[1440,900],[375,812]]) {
      await page.setViewportSize({width,height});
      if (process.env.SHOP_SHOTS) await snap(path.join(process.env.SHOP_SHOTS, view+'-'+width));
      const overflow = await page.evaluate(() => ['header','nav','footer','#scroll','.skin-grid'].filter(selector => {
        const node = document.querySelector(selector);
        return node && node.scrollWidth > node.clientWidth + 1;
      }));
      assert.deepEqual(overflow, [], view+' overflows at '+width);
    }
  }

  const fresh = await saved();
  assert.deepEqual([fresh.coins, fresh.tickets, fresh.owned, fresh.draws], [0,1,[],[]]);
  await layouts('lobby');
  await click('shop');
  assert(await page.isDisabled('[data-act="redeem:1"]'));
  await click('shop:skins');
  await layouts('catalog');
  const skins = new Set();
  for (let tier = 1; tier <= 5; tier++) {
    await click('shop:rank-'+tier);
    const items = await page.locator('.skin-tile').evaluateAll(nodes => nodes.map(n => n.dataset.act));
    assert.equal(items.length, 18);
    items.forEach(id => skins.add(id));
  }
  assert.equal(skins.size, 90);
  await click('shop:pick-5');
  assert.equal(await page.locator('[data-act="shop:buy-5"]').count(), 0);
  assert.match(await page.textContent('.shop-left'), /Character Draw/);
  await click('shop:back-5');
  await click('shop:pick-29');
  assert.equal(await page.locator('[data-act="shop:buy-29"]').count(), 0);
  assert.match(await page.textContent('.shop-left'), /9,000/);
  assert.deepEqual((await saved()).owned, []);
  await click('close');

  await click('draw');
  await click('draw:skins');
  await click('pull:1');
  await page.waitForSelector('.resultsGrid .prize');
  const first = await saved();
  assert.deepEqual([first.coins, first.tickets, first.draws.length, first.owned.length], [0,0,1,1]);
  await reload();
  await click('draw');
  await click('draw:skins');
  await click('pull:1');
  assert(await page.isVisible('#modal.store'));
  const retry = await saved();
  assert.deepEqual([retry.tickets, retry.draws, retry.owned], [0,first.draws,first.owned]);

  // Seed an older save only in the disposable browser context created by go.cjs.
  await page.evaluate(([k, state]) => localStorage.setItem(k, JSON.stringify(state)),
    [key, {...fresh, profile:'Alex', recruited:['alden'], coins:1200, tickets:15}]);
  await reload();
  assert.equal(await page.textContent('#money'), '1,200');
  assert.equal(await page.textContent('#tickets'), '15');
  await click('shop');
  await click('shop:skins');
  await click('shop:pick-1');
  assert.equal((await saved()).coins, 1200);
  await click('shop:buy-1');
  await click('wear:1');
  await reload();
  const bought = await saved();
  assert.deepEqual([bought.profile, bought.coins, bought.owned, bought.marshal], ['Alex',600,[1],1]);
  await click('shop');
  await click('shop:skins');
  await click('shop:pick-1');
  assert.match(await page.textContent('.shop-left'), /owned/i);
  assert.equal(await page.locator('[data-act="shop:buy-1"]').count(), 0);
  await click('shop:back-1');
  await click('shop:tickets');
  await click('redeem:1');
  const trade = await saved();
  assert.deepEqual([trade.coins, trade.tickets, trade.owned], [300,16,[1]]);
  console.log('Offline shop OK: starter draw, 90 skins, prior save, purchase, equip and ticket exchange');
}).catch(error => { console.error(error); process.exitCode = 1; });

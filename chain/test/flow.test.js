import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createWalletClient, custom, getAddress } from 'viem';
import { readFileSync } from 'node:fs';
import ganache from 'ganache';
import { kubTestnet, publicKub } from '../src/chain.js';
import { gameServer } from '../src/play.js';
import { openSession } from '../src/atlas.js';

async function start(t, demo) {
  const server = await gameServer({ demo, env: {} });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server[Symbol.asyncDispose]());
  const base = 'http://127.0.0.1:' + server.address().port;
  const actualFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (path, options) => {
    assert.match(path, /^\/(?!\/)/);
    return actualFetch(base + path, options);
  });
}

test('HTTP + SDK on isolated local EVM: one Phantom claim, cancel, relist, pay, reconnect', async t => {
  await start(t, true);
  const seller = await openSession();
  assert.equal(seller.mode, 'demo');
  assert.ok(seller.ready);
  await seller.connectKub('seller');
  assert.deepEqual((await seller.refresh()).owned, []);
  await seller.connectPhantom();
  const { mints, eligible } = await seller.nfts();
  assert.ok(eligible);
  const item = await seller.claim(mints[0]);
  const tokenId = String(item.tokenId);
  assert.deepEqual((await seller.refresh()).owned, [{ tokenId, listingId: null }]);
  assert.deepEqual(await seller.nfts(), { mints: [], eligible: false });
  await assert.rejects(seller.claim(mints[0]), /claimed/);
  const order = { action: 'list', price: '10.25', tokenId };
  await seller.trade(order);
  assert.equal((await seller.refresh()).owned[0].listingId, '1');
  await seller.trade({ action: 'cancel', id: '1' });
  await seller.trade(order);
  const buyer = await openSession();
  const account = await buyer.connectKub('buyer');
  assert.deepEqual((await buyer.refresh()).listings, [{ id: '2', seller: item.owner, price: order.price, tokenId }]);
  const buy = { action: 'buy', id: '2', price: order.price };
  await assert.rejects(buyer.trade(buy), /Insufficient/);
  await buyer.faucet();
  await buyer.trade(buy);
  const after = await seller.refresh();
  assert.equal(after.usdt, '10.25');
  assert.deepEqual(after.owned, []);
  assert.deepEqual(after.listings, []);
  assert.equal((await buyer.refresh()).usdt, '89.75');
  assert.equal((await (await fetch('/items/' + tokenId)).json()).owner, account);
  await buyer.disconnect();
  const again = await openSession();
  await again.connectKub('buyer');
  assert.deepEqual((await again.refresh()).owned, [{ tokenId, listingId: null }]);
  await again.disconnect();
  await seller.disconnect();
});

test('unconfigured Testnet has no simulation, bridge, or claim access', async t => {
  await start(t, false);
  const session = await openSession();
  assert.equal(session.mode, 'testnet');
  assert.equal(session.ready, false);
  const config = await (await fetch('/config')).json();
  assert.equal(config.chainId, 25925);
  assert.equal(config.mintCount, 0);
  assert.equal(config.token, null);
  assert.equal(config.seller, undefined);
  assert.equal((await fetch('/bridge/quote')).status, 404);
  const post = (path, origin) => fetch(path, { method:'POST', headers: {
    'Content-Type': 'application/json', ...(origin && { origin })
  }, body: '{}' });
  assert.equal((await post('/rpc')).status, 405);
  assert.equal((await post('/solana/challenge')).status, 503);
  assert.equal((await post('/setup', 'https://example.org')).status, 403);
  assert.equal((await post('/setup')).status, 400);
});

test('local testnet registration validates deployed contracts before enabling the marketplace', async t => {
  const node = ganache.server({ chain: { chainId: 25925, hardfork: 'istanbul' }, logging: { quiet: true } });
  await node.listen(0, '127.0.0.1');
  t.after(() => node.close());
  const url = 'http://127.0.0.1:' + node.address().port;
  const server = await gameServer({ env: { KUB_TESTNET_RPC: url } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server[Symbol.asyncDispose]());
  const base = 'http://127.0.0.1:' + server.address().port;
  const cfg = async () => (await fetch(base + '/config')).json();
  const client = publicKub(url, kubTestnet);
  const wallet = createWalletClient({ chain: kubTestnet, transport: custom(node.provider) });
  const [account] = await wallet.getAddresses();
  const params = { account, gas: 6000000n, gasPrice: await client.getGasPrice() };
  const artifact = name => JSON.parse(readFileSync(new URL('../artifacts/' + name + '.json', import.meta.url)));
  async function deploy(name, ...args) {
    const hash = await wallet.deployContract({ ...params, ...artifact(name), args });
    return getAddress((await client.getTransactionReceipt({ hash })).contractAddress);
  }
  const token = await deploy('MockUSDT');
  const collection = await deploy('GameItems', account, '');
  const market = await deploy('ItemMarket', token, collection);
  const setup = data => fetch(base + '/setup', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: base },
    body: JSON.stringify({ token, collection, market, ...data })
  });
  assert.equal((await setup({ collection: token })).status, 409);
  assert.equal((await setup()).status, 409);
  assert.equal((await cfg()).market, null);
  await wallet.writeContract({ ...params, address: collection, abi: artifact('GameItems').abi,
    functionName: 'setClaimSigner', args: [(await cfg()).signer] });
  assert.deepEqual(await (await setup()).json(), { ready: true });
  assert.equal((await cfg()).market, market);
  assert.equal((await (await fetch(base + '/chain')).json()).symbol, 'MockUSDT');
  assert.equal((await (await fetch(base + '/market')).json()).collection, collection);
});

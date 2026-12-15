import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { marketFixture } from './fixture.js';
import { gameClient } from '../src/game.js';
import { connectKubWallet } from '../src/wallet.js';

test('web wallet signs each step on local EVM, delivery confirmed from events', async t => {
  const { client, seller, buyer, market, usdt, items, read, write } = await marketFixture(t);
  const game = gameClient(client, usdt.address, market.address);
  function connect(account) {
    const provider = new EventEmitter();
    provider.request = async ({ method, params }) => {
      if (['eth_requestAccounts', 'eth_accounts'].includes(method)) return [account];
      if (method === 'eth_sendTransaction') {
        const tx = params[0];
        assert.equal(tx.from, account);
        assert.equal(tx.chainId, '0x60');
        return client.request({ method, params: [{ ...tx, gas: '0x70000' }] });
      }
      return client.request({ method, params });
    };
    return connectKubWallet({ provider });
  }
  const alice = await connect(seller);
  const bob = await connect(buyer);
  await write(seller, items, 'mint', seller, 23n);
  await write(seller, usdt, 'mint', buyer, 6000000n);
  await write(buyer, usdt, 'approve', market.address, 1n);
  const listed = await game.trade(alice, { action: 'list', tokenId: '23', price: '4.25' });
  assert.equal(listed.listed[0].id, 1n);
  assert.equal((await game.item('23')).listing.id, 1n);
  assert.equal((await game.listings()).items[0].price, '4.25');
  const order = { action: 'buy', id: '1', price: '4.25' };
  const steps = [];
  const buying = game.trade(bob, order, e => { if (e.status === 'confirmed') steps.push(e.action); });
  await assert.rejects(game.trade(bob, order), /already in progress/);
  const result = await buying;
  assert.deepEqual(steps, ['resetUSDT', 'approveUSDT', 'buy']);
  assert.equal((await game.receipt(result.txHash)).purchases[0].buyer, buyer);
  assert.equal(await read(items, 'ownerOf', 23n), buyer);
  assert.equal((await game.item('23')).owner, buyer);
  assert.equal((await game.balance(buyer)).usdt, '1.75');
  assert.equal((await game.balance(seller)).usdt, '4.25');
  assert.equal(await game.listing('1'), null);
  await assert.rejects(game.trade(bob, order), /closed/);
  await alice.disconnect();
  await bob.disconnect();
});

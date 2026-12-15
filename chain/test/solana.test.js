import assert from 'node:assert/strict';
import test from 'node:test';
import { base58 } from '@scure/base';
import { findNfts, solanaKey } from '../src/solana.js';

const key = value => base58.encode(new Uint8Array(32).fill(value));
const owner = key(1);
const genesis = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
const program = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const fetchRpc = answer => async (_, { body }) => {
  const { id, method, params } = JSON.parse(body);
  return Response.json({ jsonrpc: '2.0', id, result: answer(method, params) });
};

test('Solana rejects invalid public keys and unreliable RPC responses', async () => {
  for (const bad of [null, 1, 'a', key(0), key(2) + ' ', '0'.repeat(32)]) {
    assert.throws(() => solanaKey(bad), /Invalid Solana address/);
  }
  await assert.rejects(findNfts(owner, { mints: ['bad'] }), /Invalid Solana address/);
  await assert.rejects(findNfts(owner, { fetchImpl: fetchRpc(() => 'devnet') }), /Mainnet required/);
  await assert.rejects(findNfts(owner, { fetchImpl: () => new Response('', { status: 429 }) }), { status: 503 });
  await assert.rejects(findNfts(owner, { fetchImpl: () => Response.json({ id: -1 }) }), { status: 502 });
  await assert.rejects(findNfts(owner, { fetchImpl: () => { throw Error('offline'); } }), { status: 502 });
});

test('Token-2022 discovery checks both programs and reconfirms ownership and supply at one finalized slot', async () => {
  const calls = [];
  const parsed = (type, info) => ({ owner: program, executable: false, data: { parsed: { type, info } } });
  const holding = (mint, holder = owner) => parsed('account', {
    owner: holder, mint, state: 'frozen', tokenAmount: { amount: '1', decimals: 0 }
  });
  const token = supply => parsed('mint', { supply, decimals: 0, isInitialized: true });
  let slot = 11;
  const fetchImpl = fetchRpc((method, params) => {
    if (method === 'getGenesisHash') return genesis;
    calls.push(params);
    if (method === 'getTokenAccountsByOwner') {
      const rows = [2, 3, 4].map(id => ({ pubkey: key(id + 10), account: holding(key(id)) }));
      return { context: { slot: 10 }, value: params[1].programId === program ? rows : [] };
    }
    return { context: { slot }, value: [
      token('1'), holding(key(2)), token('2'), holding(key(3)), token('1'), holding(key(4), key(5))
    ] };
  });
  assert.deepEqual(await findNfts(owner, { fetchImpl }), [key(2)]);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls.slice(0, 2).map(c => c[1].programId), [
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', program
  ]);
  assert.deepEqual(calls[2], [[2, 12, 3, 13, 4, 14].map(key),
    { encoding: 'jsonParsed', commitment: 'finalized', minContextSlot: 10 }]);
  slot = 9;
  await assert.rejects(findNfts(owner, { fetchImpl }), /Incomplete Solana snapshot/);
});

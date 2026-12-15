import assert from 'node:assert/strict'
import test from 'node:test'
import { chainInfo, kub, kubTestnet, KUB_USDT, publicKub, walletBalance } from '../src/chain.js'
import { marketFixture } from './fixture.js'

test('Testnet reads tKUB before deployment and switches to MockUSDT only when configured', async t => {
  assert.equal(publicKub().chain.id, 96)
  assert.equal(publicKub(undefined, kubTestnet).chain.id, 25925)
  const { client, seller, usdt, market, write } = await marketFixture(t, 25925)
  const before = await chainInfo(client, null)
  assert.equal(before.chainId, 25925)
  assert.equal(before.usdt, null)
  assert.equal(before.decimals, null)
  assert.equal(before.symbol, null)
  const balance = await walletBalance(client, before, seller)
  assert.ok(Number(balance.kub) > 0)
  assert.equal(balance.usdt, null)
  assert.equal(balance.balanceAtomic, null)
  assert.equal(balance.allowanceAtomic, null)
  await write(seller, usdt, 'mint', seller, 1_250_000n)
  const after = await chainInfo(client, usdt.address)
  assert.equal(after.usdt, usdt.address)
  assert.equal(after.symbol, 'MockUSDT')
  assert.equal(after.decimals, 6)
  const funded = await walletBalance(client, after, seller, market.address)
  assert.equal(funded.usdt, '1.25')
  assert.equal(funded.allowanceAtomic, 0n)
})

test('rejects mismatched RPCs, missing Mainnet token and unexpected token metadata', async () => {
  const rpc = {
    chain: kubTestnet,
    getChainId: () => 96,
    getBlockNumber: () => 1n,
    getGasPrice: () => 1n,
    readContract: ({ functionName }) => functionName === 'symbol' ? 'USDT' : 18,
  }
  await assert.rejects(chainInfo(rpc, null), /Wrong RPC/)
  await assert.rejects(chainInfo({ ...rpc, chain: { id: 1 } }, KUB_USDT), /Unsupported/)
  await assert.rejects(chainInfo({ ...rpc, chain: kub }, null), /Missing/)
  await assert.rejects(chainInfo({ ...rpc, chain: kub }, KUB_USDT), /metadata/)
  await assert.rejects(chainInfo({ ...rpc, getChainId: () => 25925 }, KUB_USDT), /metadata/)
  await assert.rejects(chainInfo({ ...rpc, getChainId: () => 25925,
    readContract: ({ functionName }) => functionName === 'symbol' ? 'USDT' : 6 }, KUB_USDT), /metadata/)
  await assert.rejects(chainInfo(rpc, undefined), /address/)
})

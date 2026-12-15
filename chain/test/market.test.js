import test from 'node:test'
import assert from 'node:assert/strict'
import { parseEventLogs, zeroAddress } from 'viem'
import { marketFixture } from './fixture.js'

test('ERC-721 marketplace settles KUB-style USDT atomically on Istanbul', async t => {
  const { client, seller, buyer, other, usdt, items, market, read, write } = await marketFixture(t)
  function reject(account, functionName, ...args) {
    return assert.rejects(
      client.simulateContract({ ...market, account, functionName, args }),
      /revert/i,
    )
  }

  const price = 1_250_000n
  await assert.rejects(client.simulateContract({
    ...items, account: buyer, functionName: 'mint', args: [buyer, 7n]
  }), /revert/i)
  await write(seller, items, 'mint', seller, 7n)
  assert.equal(await read(items, 'tokenURI', 7n), 'https://example.org/items/7')
  await assert.rejects(client.simulateContract({
    ...items, account: seller, functionName: 'mint', args: [buyer, 7n]
  }), /revert/i)
  await write(seller, usdt, 'mint', buyer, price)
  await reject(seller, 'list', 7n, price)
  await write(seller, items, 'approve', market.address, 7n)
  await reject(other, 'list', 7n, price)
  await reject(seller, 'list', 7n, 0n)
  await write(seller, market, 'list', 7n, price)
  await reject(seller, 'list', 7n, price + 1n)
  await reject(other, 'cancel', 1n)
  await write(seller, market, 'cancel', 1n)
  assert.equal(await read(market, 'activeListing', 7n), 0n)

  await write(seller, items, 'approve', zeroAddress, 7n)
  await write(seller, items, 'approve', market.address, 7n)
  await write(seller, market, 'list', 7n, price)
  await reject(seller, 'buy', 2n)
  await reject(buyer, 'buy', 2n)
  await write(other, usdt, 'approve', market.address, price)
  await reject(other, 'buy', 2n)
  await write(buyer, usdt, 'approve', market.address, price)
  await reject(buyer, 'buy', 1n)
  await write(seller, items, 'approve', zeroAddress, 7n)
  await reject(buyer, 'buy', 2n)
  await write(seller, items, 'transferFrom', seller, other, 7n)
  await write(other, items, 'approve', market.address, 7n)
  await reject(buyer, 'buy', 2n)
  assert.equal(await read(usdt, 'balanceOf', buyer), price)

  await write(other, market, 'list', 7n, price)
  assert.deepEqual(await read(market, 'listings', 2n), [zeroAddress, 0n, 0n])
  assert.deepEqual(await read(market, 'listings', 3n), [other, 7n, price])
  assert.equal(await read(market, 'activeListing', 7n), 3n)
  const purchase = await write(buyer, market, 'buy', 3n)
  const events = parseEventLogs({ abi: market.abi, logs: purchase.logs, eventName: 'Purchased' })
  assert.equal(events.length, 1)
  assert.deepEqual(events[0].args, { id: 3n, buyer, seller: other, tokenId: 7n, price })
  assert.equal(await read(items, 'ownerOf', 7n), buyer)
  assert.equal(await read(usdt, 'balanceOf', buyer), 0n)
  assert.equal(await read(usdt, 'balanceOf', other), price)
  assert.equal(await read(market, 'activeListing', 7n), 0n)
  await reject(buyer, 'buy', 3n)
})

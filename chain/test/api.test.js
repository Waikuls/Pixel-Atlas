import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { api } from '../src/server.js'
import { marketFixture } from './fixture.js'

test('HTTP marketplace prepares unsigned transactions and verifies payment and delivery', async t => {
  const { client, seller, buyer, other, usdt, items, market, read, write, gas } = await marketFixture(t)
  await write(seller, items, 'mint', seller, 7n)
  await write(seller, usdt, 'mint', buyer, 1_250_000n)
  await write(buyer, usdt, 'approve', market.address, 1n)

  const server = api({ client, token: usdt.address, market: market.address })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server[Symbol.asyncDispose]())
  const base = 'http://127.0.0.1:' + server.address().port

  async function request(path, order, status = 200) {
    const response = await fetch(base + path, order && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    })
    const data = await response.json()
    assert.equal(response.status, status, JSON.stringify(data))
    if (status >= 400) assert.ok(data.error)
    return data
  }
  async function execute(order, expectedStep, target) {
    const { action, transaction } = await request('/market/prepare', order)
    assert.equal(action, expectedStep)
    const { from, to, data, chainId, value } = transaction
    assert.equal(from, order.account)
    assert.equal(to, target.address)
    assert.equal(chainId, 96)
    assert.equal(value, '0x0')
    const hash = await client.sendTransaction({ ...gas, account: from, to, data, value: BigInt(value) })
    const receipt = await request('/receipts/' + hash)
    assert.equal(receipt.status, 'success')
    assert.equal(receipt.txHash, hash)
    return receipt
  }

  const wallet = () => request('/wallet/' + buyer)
  const list = { action: 'list', account: seller, tokenId: '7', price: '1.25' }
  const buy = { action: 'buy', account: buyer, id: '2', price: list.price }
  assert.equal((await request('/chain')).chainId, 96)
  assert.equal((await request('/items/7')).owner, seller)
  await request('/items/702', undefined, 404)
  assert.equal((await wallet()).usdt, '1.25')
  assert.deepEqual((await request('/market')).items, [])
  await request('/market/prepare', { ...list, price: '1.0000001' }, 400)
  await request('/market/prepare', { ...list, account: other }, 409)
  await execute(list, 'approveItem', items)
  const first = await execute(list, 'list', market)
  assert.deepEqual(first.listed, [{ id: '1', seller, tokenId: '7', price: '1250000' }])
  const cancel = { action: 'cancel', account: seller, id: '1' }
  await request('/market/prepare', { ...cancel, account: buyer }, 409)
  assert.deepEqual((await execute(cancel, 'cancel', market)).cancelled, [{ id: '1' }])
  await request('/market/prepare', { ...buy, id: '1' }, 404)

  await execute(list, 'list', market)
  const item = await request('/market/2')
  assert.equal(item.price, '1.25')
  assert.deepEqual((await request('/market')).items, [item])
  await request('/market/prepare', { ...buy, price: '1.24' }, 409)
  await request('/market/prepare', { ...buy, account: other }, 409)
  assert.equal((await wallet()).allowanceAtomic, '1')
  await execute(buy, 'resetUSDT', usdt)
  assert.equal((await wallet()).allowanceAtomic, '0')
  const approval = await execute(buy, 'approveUSDT', usdt)
  assert.deepEqual(approval.purchases, [])
  assert.equal((await wallet()).allowanceAtomic, '1250000')
  const purchased = await execute(buy, 'buy', market)
  assert.deepEqual(purchased.purchases, [{ id: '2', buyer, seller, tokenId: '7', price: '1250000' }])
  assert.equal(await read(items, 'ownerOf', 7n), buyer)
  assert.equal((await request('/items/7')).owner, buyer)
  assert.equal((await wallet()).usdt, '0')
  assert.equal((await request('/wallet/' + seller)).usdt, '1.25')
  assert.deepEqual((await request('/market')).items, [])
  await request('/market/prepare', buy, 404)
})

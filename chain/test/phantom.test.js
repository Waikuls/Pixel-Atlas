import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { base58 } from '@scure/base'
import { connectPhantom } from '../src/phantom.js'

const owner = base58.encode(new Uint8Array(32).fill(1))
const other = base58.encode(new Uint8Array(32).fill(2))

class Phantom extends EventEmitter {
  isPhantom = true
  publicKey = { toString: () => owner }
  async connect() { return { publicKey: this.publicKey } }
  async signMessage(bytes, encoding) {
    this.message = { bytes, encoding }
    return { signature: new Uint8Array(64).fill(10), publicKey: this.publicKey }
  }
  async disconnect() {
    this.publicKey = null
    this.emit('disconnect')
  }
}

test('injected Phantom signs the exact UTF-8 challenge and disconnects', async t => {
  const provider = new Phantom()
  const previous = globalThis.window
  globalThis.window = { phantom: { solana: provider } }
  t.after(() => {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  })
  const wallet = await connectPhantom()
  assert.equal(wallet.address, owner)
  const message = 'ยืนยันสิทธิ์บน KUB\nMint: 123'
  const pending = wallet.signMessage(message)
  await assert.rejects(wallet.signMessage(message), /already pending/)
  assert.equal(await pending, '0x' + '0a'.repeat(64))
  assert.deepEqual(provider.message, { bytes: new TextEncoder().encode(message), encoding: 'utf8' })
  await wallet.disconnect()
  assert.equal(provider.publicKey, null)
  assert.deepEqual(provider.eventNames(), [])
  await assert.rejects(wallet.signMessage(message), /Reconnect/)
})

test('Phantom rejects missing providers and preserves wallet cancellation errors', async () => {
  await assert.rejects(connectPhantom({ provider: {} }), /HTTPS.*Phantom mobile browser/)
  const provider = new Phantom()
  const rejected = Object.assign(new Error('Declined'), { code: 4001 })
  provider.connect = async () => { throw rejected }
  await assert.rejects(connectPhantom({ provider }), { code: 4001 })
  delete provider.connect
  const wallet = await connectPhantom({ provider })
  await assert.rejects(wallet.signMessage('  '), /challenge/)
  assert.equal(provider.message, undefined)
  provider.signMessage = async () => { throw rejected }
  await assert.rejects(wallet.signMessage('Sign'), { code: 4001 })
  provider.signMessage = async () => ({ signature: new Uint8Array(63) })
  await assert.rejects(wallet.signMessage('Retry'), /Invalid Phantom signature/)
  delete provider.signMessage
  assert.equal(await wallet.signMessage('Retry'), '0x' + '0a'.repeat(64))
})

test('Phantom rejects stale accounts during signature requests and removes event listeners', async () => {
  for (const change of [
    p => p.emit('disconnect'),
    p => p.emit('accountChanged', null),
    p => p.emit('accountChanged', other),
    p => { p.publicKey = other },
    p => { p.isConnected = false },
    (p, proof) => { proof.publicKey = other }
  ]) {
    const provider = new Phantom()
    let count = 0
    const wallet = await connectPhantom({ provider, onDisconnect: () => count++ })
    provider.signMessage = async () => {
      const proof = { signature: new Uint8Array(64), publicKey: owner }
      change(provider, proof)
      return proof
    }
    await assert.rejects(wallet.signMessage('Confirm'), /Reconnect/)
    await assert.rejects(wallet.signMessage('Retry'), /Reconnect/)
    assert.equal(count, 1)
    assert.deepEqual(provider.eventNames(), [])
  }
})

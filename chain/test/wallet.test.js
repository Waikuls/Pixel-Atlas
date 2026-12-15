import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { connectKubWallet } from '../src/wallet.js'
import { kubTestnet } from '../src/chain.js'

const account = '0x' + '11'.repeat(20)
const to = '0x' + '22'.repeat(20)
const hash = '0x' + '33'.repeat(32)
const tx = { to, data: '0x12345678', value: '17' }

class Provider extends EventEmitter {
  chain = '0x60'
  accounts = [account]
  price = '0x111'
  requests = []
  async request({ method, params }) {
    this.requests.push(method)
    switch (method) {
      case 'eth_chainId': return this.chain
      case 'eth_requestAccounts':
      case 'eth_accounts': return this.accounts
      case 'eth_gasPrice': return this.price
      case 'eth_sendTransaction':
        if (this.reject) throw Object.assign(new Error('Declined'), { code: 4001 })
        this.sent = params[0]
        return hash
      case 'wallet_switchEthereumChain':
        if (!this.added) throw Object.assign(new Error('Unknown chain'), { code: 4902 })
        this.chain = params[0].chainId
        return null
      case 'wallet_addEthereumChain':
        this.added = params[0]
        return null
      default: throw new Error('Unexpected request ' + method)
    }
  }
}

test('selects KUB by EIP-6963 rdns and sends legacy transactions using the live fee', async t => {
  const provider = new Provider()
  const previous = globalThis.window
  const host = new EventTarget()
  globalThis.window = host
  t.after(() => {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  })
  host.addEventListener('eip6963:requestProvider', () => {
    for (const rdns of ['other.wallet', 'com.kubwallet']) {
      const detail = { info: { rdns }, provider: rdns === 'com.kubwallet' ? provider : new Provider() }
      host.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }))
    }
  })
  const wallet = await connectKubWallet()
  assert.equal(wallet.address, account)
  assert.equal(await wallet.send(tx), hash)
  assert.deepEqual(provider.sent, {
    from: account, to, data: tx.data, value: '0x11', chainId: '0x60', type: '0x0', gasPrice: '0x111',
  })
  provider.price = '0x222'
  await wallet.send(tx)
  assert.equal(provider.sent.gasPrice, '0x222')
  await wallet.disconnect()
  assert.deepEqual(provider.eventNames(), [])
  await assert.rejects(wallet.send(tx), /disconnected/)
})

test('adds missing network, rechecks the active chain, and allows retry after rejection', async () => {
  const provider = new Provider()
  provider.chain = '0x1'
  const wallet = await connectKubWallet({ provider })
  assert.equal(provider.added.chainId, '0x60')
  assert.equal(provider.chain, '0x60')
  provider.reject = true
  await assert.rejects(wallet.send(tx), { code: 4001 })
  provider.reject = false
  const sending = wallet.send(tx)
  await assert.rejects(wallet.send(tx), /already pending/)
  assert.equal(await sending, hash)
})

test('stale sessions cannot send even when the provider omits change events', async () => {
  for (const change of [
    p => { p.accounts = [to] },
    p => { p.chain = '0x1' },
    p => p.emit('disconnect'),
    p => p.emit('accountsChanged', []),
    p => p.emit('chainChanged', '0x1'),
  ]) {
    const provider = new Provider()
    let disconnects = 0
    const wallet = await connectKubWallet({ provider, onDisconnect: () => disconnects++ })
    change(provider)
    await assert.rejects(wallet.send(tx), /Reconnect/)
    assert.equal(provider.sent, undefined)
    assert.equal(disconnects, 1)
    assert.deepEqual(provider.eventNames(), [])
  }
})

test('invalid prepared transactions are rejected before sending a request', async () => {
  const provider = new Provider()
  const wallet = await connectKubWallet({ provider })
  const count = provider.requests.length
  for (const invalid of [{ chainId: 1 }, { from: to }, { to: 'invalid' }, { data: '0x1' }, { value: '-1' }]) {
    await assert.rejects(wallet.send({ ...tx, ...invalid }))
  }
  await assert.rejects(wallet.deploy({ data: '0x6000' }), /Testnet/)
  assert.equal(provider.requests.length, count)
})

test('KUB Testnet selects MetaMask by EIP-6963, adds 25925 and deploys only there', async t => {
  const provider = new Provider()
  const host = new EventTarget()
  globalThis.window = host
  t.after(() => { delete globalThis.window })
  host.ethereum = new Provider()
  host.addEventListener('eip6963:requestProvider', () => {
    for (const rdns of ['com.kubwallet', 'io.metamask']) {
      const detail = { info: { rdns }, provider: rdns === 'io.metamask' ? provider : host.ethereum }
      host.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }))
    }
  })
  const wallet = await connectKubWallet({ chain: kubTestnet })
  assert.deepEqual(host.ethereum.requests, [])
  assert.equal(provider.added.chainId, '0x6545')
  assert.equal(provider.added.nativeCurrency.symbol, 'tKUB')
  assert.deepEqual(provider.added.rpcUrls, ['https://rpc-testnet.bitkubchain.io'])
  assert.deepEqual(provider.added.blockExplorerUrls, ['https://testnet.kubscan.com'])
  const create = { data: '0x6000' }
  await assert.rejects(wallet.send(create))
  await assert.rejects(wallet.send({ ...tx, chainId: 96 }))
  for (const invalid of [{ chainId: 96 }, { from: to }, { to }, { data: '0x' }, { data: '0x1' }, { value: 1n }]) {
    await assert.rejects(wallet.deploy({ ...create, ...invalid }))
  }
  assert.equal(provider.sent, undefined)
  provider.reject = true
  await assert.rejects(wallet.deploy(create), { code: 4001 })
  provider.reject = false
  const deploying = wallet.deploy(create)
  await assert.rejects(wallet.send(tx), /already pending/)
  assert.equal(await deploying, hash)
  assert.deepEqual(provider.sent, {
    from: account, data: create.data, value: '0x0', chainId: '0x6545', type: '0x0', gasPrice: '0x111',
  })
  await wallet.send(tx)
  assert.equal(provider.sent.to, to)
  provider.chain = '0x60'
  await assert.rejects(wallet.deploy(create), /Reconnect on KUB Testnet/)
  assert.equal(provider.sent.to, to)
})

test('Testnet supports legacy injection and never pairs via KUB WalletConnect', async t => {
  await assert.rejects(connectKubWallet({ chain: { id: 1 } }), /Unsupported/)
  await assert.rejects(connectKubWallet({ chain: kubTestnet, projectId: 'unused' }), /MetaMask/)
  const host = new EventTarget()
  globalThis.window = host
  t.after(() => { delete globalThis.window })
  host.ethereum = new Provider()
  const wallet = await connectKubWallet({ chain: kubTestnet })
  assert.equal(host.ethereum.chain, '0x6545')
  await wallet.disconnect()
})

test('WalletConnect pairs on 96 and passes the URI to the custom QR view', async t => {
  const { EthereumProvider } = await import('@walletconnect/ethereum-provider')
  const provider = new Provider()
  provider.chain = 96
  provider.connect = async () => {
    provider.emit('display_uri', 'wc:test@2?example')
    provider.session = { expiry: Date.now() / 1000 + 60 }
  }
  provider.disconnect = async () => { provider.session = undefined }
  t.mock.method(EthereumProvider, 'init', async config => {
    assert.equal(config.projectId, 'test-project-id')
    assert.deepEqual(config.chains, [96])
    assert.equal(config.rpcMap[96], 'https://rpc.bitkubchain.io')
    assert.equal(config.showQrModal, false)
    return provider
  })
  const host = new EventTarget()
  host.location = { origin: 'https://example.test' }
  globalThis.window = host
  globalThis.document = { title: 'Wallet test' }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  let displayed
  const wallet = await connectKubWallet({
    projectId: 'test-project-id',
    onUri: uri => { displayed = uri },
  })
  assert.equal(displayed, 'wc:test@2?example')
  assert.equal(provider.listenerCount('display_uri'), 0)
  assert.equal(await wallet.send(tx), hash)
  await wallet.disconnect()
  assert.equal(provider.session, undefined)
})

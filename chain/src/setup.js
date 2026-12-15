import { encodeDeployData, encodeFunctionData, formatEther, isHash, parseAbi } from 'viem'
import { address, kubTestnet, publicKub, requireValue } from './chain.js'
import { claimAbi } from './claim.js'
import { connectKubWallet } from './wallet.js'
import { request } from './atlas.js'

const contracts = { token: 'MockUSDT', collection: 'GameItems', market: 'ItemMarket' }
const keys = Object.keys(contracts)
const ownerAbi = parseAbi(['function owner() view returns (address)'])

export async function setup() {
  const el = id => document.getElementById(id)
  const client = publicKub(undefined, kubTestnet)
  const connect = el('connect'), refresh = el('refresh'), next = el('next')
  let wallet, storageKey, progress, action

  function status(message, error = false) {
    el('status').className = error ? 'error' : ''
    el('status').textContent = message
  }
  function row(key, value, done) {
    const item = el(key)
    item.querySelector('code').textContent = value || ''
    item.classList.toggle('done', done)
    item.removeAttribute('aria-current')
  }
  function save() {
    localStorage.setItem(storageKey, JSON.stringify(progress))
  }
  function transaction(hash) {
    requireValue(isHash(hash), 'Invalid transaction hash.')
    el('tx').href = kubTestnet.blockExplorers.default.url + '/tx/' + hash
    el('tx').textContent = 'KUB Scan ↗ ' + hash
    el('tx').hidden = false
  }
  async function config() {
    const [cfg, chainId] = await Promise.all([request('/config'), client.getChainId()])
    requireValue(cfg.mode === 'testnet' && cfg.chainId === kubTestnet.id && chainId === cfg.chainId,
      'This page requires KUB Testnet (chain ID 25925).')
    cfg.signer = address(cfg.signer)
    return cfg
  }
  async function confirmPending(account) {
    const { key, hash } = progress.pending
    requireValue(keys.includes(key) || key === 'signer', 'The saved setup step is invalid.')
    transaction(hash)
    status('Transaction sent. Waiting for KUB Testnet confirmation.')
    const receipt = await client.waitForTransactionReceipt({ hash, timeout: 180000, checkReplacement: false })
    requireValue(receipt.transactionHash === hash && address(receipt.from) === account,
      'The transaction does not match this wallet.')
    if (receipt.status !== 'success') {
      delete progress.pending
      save()
      throw new Error('Transaction failed. Select “Check again” to retry this step.')
    }
    if (key === 'signer') {
      requireValue(address(receipt.to) === progress.collection, 'The transaction targets a different GameItems address.')
    } else {
      const deployed = address(receipt.contractAddress)
      requireValue(!receipt.to && await client.getCode({ address: deployed }), 'Could not find the deployed contract on KUB Testnet.')
      progress[key] = deployed
    }
    delete progress.pending
    save()
  }

  async function inspect() {
    const account = wallet.address
    progress = JSON.parse(localStorage.getItem(storageKey) || '{}')
    const cfg = await config()
    if (progress.pending) await confirmPending(account)
    requireValue(wallet?.address === account, 'Reconnect your wallet.')
    status('Checking contracts and estimating fees…')
    for (const key of keys) {
      const value = cfg[key] || progress[key]
      if (value) progress[key] = address(value)
      row(key, progress[key], !!value)
    }
    save()
    const { token, collection, market } = progress
    const [balance, signer] = await Promise.all([
      client.getBalance({ address: account }),
      collection && client.readContract({ address: collection, abi: claimAbi, functionName: 'claimSigner' })
    ])
    el('balance').textContent = formatEther(balance) + ' tKUB'
    row('signer', cfg.signer, signer === cfg.signer)
    const key = keys.find(k => !progress[k]) || 'signer'
    if (key === 'signer' && signer === cfg.signer) {
      if (!keys.every(k => cfg[k])) {
        const result = await request('/setup', { token, collection, market })
        requireValue(result.ready, 'The server could not register these contracts.')
      }
      status(cfg.mintCount ? 'Setup complete. Enter the game to claim or trade Sol Crown.'
        : 'The market is ready. Add eligible Solana mint addresses to enable Sol Crown claims.')
      el('lobby').textContent = 'Enter game →'
      return
    }
    el(key).setAttribute('aria-current', 'step')
    if (key === 'signer') {
      const owner = await client.readContract({ address: collection, abi: ownerAbi, functionName: 'owner' })
      requireValue(owner === account, 'To set the signer, connect the GameItems owner wallet ' + owner)
    }
    requireValue(balance > 0n, 'You need tKUB for network fees. Get some from the faucet, then select “Check again”.')
    let tx
    if (key === 'signer') {
      tx = { to: collection, data: encodeFunctionData({
        abi: claimAbi, functionName: 'setClaimSigner', args: [cfg.signer]
      }) }
    } else {
      const { abi, bytecode } = await request('/artifacts/' + contracts[key] + '.json')
      const args = { token: [], collection: [account, ''], market: [token, collection] }[key]
      tx = { data: encodeDeployData({ abi, bytecode, args }) }
    }
    const [gas, price] = await Promise.all([client.estimateGas({ account, ...tx }), client.getGasPrice()])
    el('fee').textContent = 'Estimated fee ' + formatEther(gas * price) + ' tKUB · Review the total in MetaMask.'
    requireValue(balance >= gas * price, 'Insufficient tKUB for fees. Get more from the faucet, then select “Check again”.')
    status(key === 'signer' ? 'Check the signer address above before authorizing the server to approve claims.'
      : 'Ready to deploy on KUB Testnet. This transaction sends no funds to the contract.')
    next.textContent = key === 'signer' ? 'Set claim signer' : 'Deploy ' + contracts[key]
    next.dataset.step = key
    action = { key, tx, cfg }
  }

  async function run(task) {
    if (connect.disabled) return
    connect.disabled = refresh.disabled = true
    next.hidden = true
    el('fee').textContent = ''
    const previous = action
    action = null
    try {
      await task(previous)
    } catch (error) {
      const message = error.code === 4001 ? 'Canceled in your wallet. Try again when ready.'
        : progress?.pending ? 'Confirmation pending. Select “Check again” to track the same transaction.'
        : error.message?.startsWith('Install MetaMask') ? 'Install MetaMask or open this page in its in-app browser.'
        : error.shortMessage || error.message
      status(message, true)
    } finally {
      connect.disabled = refresh.disabled = false
      controls()
    }
  }
  function controls() {
    connect.hidden = !!wallet
    refresh.hidden = el('wallet').hidden = !wallet
    next.hidden = !wallet || !action
    if (!wallet) {
      for (const key of [...keys, 'signer']) row(key, '', false)
      el('fee').textContent = el('balance').textContent = ''
      el('tx').hidden = true
    }
  }
  connect.onclick = () => run(async () => {
    status('Connecting MetaMask to KUB Testnet…')
    progress = null
    await config()
    wallet = await connectKubWallet({ chain: kubTestnet, onDisconnect() {
      wallet = null
      action = null
      controls()
      status('Your wallet or network changed. Reconnect to continue.', true)
    } })
    el('account').textContent = wallet.address
    storageKey = 'pixel-atlas.setup.25925.' + wallet.address
    await inspect()
  })
  refresh.onclick = () => run(inspect)
  next.onclick = () => run(async ({ key, tx, cfg }) => {
    const latest = await config()
    requireValue([...keys, 'signer'].every(k => latest[k] === cfg[k]), 'Server settings changed. Select “Check again”.')
    requireValue(localStorage.getItem(storageKey) === JSON.stringify(progress),
      'Setup changed in another tab. Reload this page to review it.')
    status('Confirm in MetaMask…')
    const hash = tx.to ? await wallet.send(tx) : await wallet.deploy(tx)
    transaction(hash)
    progress.pending = { key, hash }
    save()
    if (!wallet) return
    await inspect()
  })
}

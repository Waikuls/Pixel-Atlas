import { getAddress, isAddress, isHash, maxUint256, toHex, zeroAddress } from 'viem'
import { kub, kubTestnet } from './chain.js'

function discoverWallet(rdns) {
  if (typeof window === 'undefined') return null
  return new Promise(resolve => {
    function finish(provider) {
      clearTimeout(timeout)
      window.removeEventListener('eip6963:announceProvider', announce)
      resolve(provider)
    }
    function announce({ detail }) {
      if (detail?.info?.rdns === rdns && detail.provider?.request) {
        finish(detail.provider)
      }
    }
    const timeout = setTimeout(() => finish(null), 1000)
    window.addEventListener('eip6963:announceProvider', announce)
    window.dispatchEvent(new Event('eip6963:requestProvider'))
  })
}

async function pair(projectId, onUri) {
  if (!projectId) throw new Error('A Reown project ID is required for WalletConnect')
  const { EthereumProvider } = await import('@walletconnect/ethereum-provider')
  const provider = await EthereumProvider.init({
    projectId,
    chains: [kub.id],
    showQrModal: !onUri,
    rpcMap: { [kub.id]: kub.rpcUrls.default.http[0] },
    customStoragePrefix: 'kub-market',
    metadata: {
      name: document.title || 'Pixel War',
      description: 'Game marketplace on KUB Chain',
      url: window.location.origin,
      icons: [],
    },
  })
  if (onUri) provider.on('display_uri', onUri)
  try {
    if (!provider.session || provider.session.expiry * 1000 <= Date.now()) {
      await provider.connect()
    }
    return provider
  } finally {
    if (onUri) provider.removeListener('display_uri', onUri)
  }
}

async function selectChain(provider, chain) {
  if (Number(await provider.request({ method: 'eth_chainId' })) === chain.id) return
  const switchChain = { method: 'wallet_switchEthereumChain', params: [{ chainId: toHex(chain.id) }] }
  try {
    await provider.request(switchChain)
  } catch (error) {
    if (error.code !== 4902) throw error
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: toHex(chain.id),
        chainName: chain.name,
        nativeCurrency: chain.nativeCurrency,
        rpcUrls: chain.rpcUrls.default.http,
        blockExplorerUrls: [chain.blockExplorers.default.url],
      }],
    })
    if (Number(await provider.request({ method: 'eth_chainId' })) !== chain.id) {
      await provider.request(switchChain)
    }
  }
}

function wei(value) {
  if (typeof value === 'string' && /^(?:0x[\da-f]+|\d+)$/i.test(value)) value = BigInt(value)
  if (typeof value !== 'bigint' || value < 0n || value > maxUint256) {
    throw new Error('Expected an unsigned integer amount in wei')
  }
  return toHex(value)
}

export async function connectKubWallet({ chain = kub, projectId, onUri, provider, onDisconnect } = {}) {
  const chainId = chain.id
  const testnet = chainId === kubTestnet.id
  if (!testnet && chainId !== kub.id) throw new Error('Unsupported KUB chain')
  const network = testnet ? kubTestnet : kub
  const injected = provider ?? await discoverWallet(testnet ? 'io.metamask' : 'com.kubwallet')
    ?? (testnet && globalThis.window?.ethereum?.request ? window.ethereum : null)
  if (testnet && !injected) throw new Error('Install MetaMask to connect to KUB Testnet.')
  const wallet = injected ?? await pair(projectId, onUri)
  const [account] = await wallet.request({ method: 'eth_requestAccounts' })
  if (!isAddress(account) || account === zeroAddress) throw new Error('No wallet account selected')
  const address = getAddress(account)
  await selectChain(wallet, network)

  let active = true
  let sending = false
  function invalidate() {
    if (!active) return
    active = false
    wallet.removeListener('accountsChanged', accountsChanged)
    wallet.removeListener('chainChanged', chainChanged)
    wallet.removeListener('disconnect', invalidate)
    onDisconnect?.()
  }
  function accountsChanged(accounts) {
    if (accounts[0]?.toLowerCase() !== address.toLowerCase()) invalidate()
  }
  function chainChanged(id) {
    if (Number(id) !== chainId) invalidate()
  }
  async function checkSession() {
    if (active) {
      const accounts = await wallet.request({ method: 'eth_accounts' })
      accountsChanged(accounts)
      chainChanged(await wallet.request({ method: 'eth_chainId' }))
    }
    if (!active) throw new Error(`Wallet disconnected or changed. Reconnect on ${network.name}.`)
  }
  await checkSession()
  wallet.on('accountsChanged', accountsChanged)
  wallet.on('chainChanged', chainChanged)
  wallet.on('disconnect', invalidate)

  async function submit({ from = address, to, data, value = 0n, chainId: targetChain = chainId }, deploy) {
    if (sending) throw new Error('Wallet confirmation already pending')
    if (Number(targetChain) !== chainId || !isAddress(from) || getAddress(from) !== address ||
        typeof data !== 'string' || !/^0x(?:[\da-fA-F]{2})*$/.test(data)) {
      throw new Error('Invalid KUB transaction')
    }
    const amount = wei(value)
    if (deploy) {
      if (!testnet || to !== undefined || data === '0x' || amount !== '0x0') {
        throw new Error('Expected a zero-value deployment on KUB Testnet')
      }
    } else if (!isAddress(to) || to === zeroAddress) {
      throw new Error('Invalid KUB transaction')
    }
    sending = true
    try {
      if (!active) throw new Error(`Wallet disconnected. Reconnect on ${network.name}.`)
      const gasPrice = wei(await wallet.request({ method: 'eth_gasPrice' }))
      await checkSession()
      const hash = await wallet.request({
        method: 'eth_sendTransaction',
        params: [{
          from: address, ...(!deploy && { to }), data, value: amount, chainId: toHex(chainId), type: '0x0', gasPrice,
        }],
      })
      if (!isHash(hash)) throw new Error('Wallet returned an invalid transaction hash')
      return hash
    } finally {
      sending = false
    }
  }

  return {
    address,
    send: tx => submit(tx, false),
    deploy: tx => submit(tx, true),
    async disconnect() {
      invalidate()
      if (!injected && wallet.session) await wallet.disconnect()
    },
  }
}

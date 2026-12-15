import { bytesToHex } from 'viem'
import { solanaKey } from './solana.js'

export async function connectPhantom({ provider = globalThis.window?.phantom?.solana, onDisconnect } = {}) {
  if (!provider?.isPhantom) {
    throw new Error('Open the HTTPS game page directly in the Phantom mobile browser or a browser with the Phantom extension.')
  }
  const { publicKey } = await provider.connect()
  const address = publicKey?.toString()
  solanaKey(address)
  let active = true
  let signing = false

  function invalidate() {
    if (!active) return
    active = false
    provider.removeListener('accountChanged', accountChanged)
    provider.removeListener('disconnect', invalidate)
    onDisconnect?.()
  }
  function accountChanged(key) {
    if (key?.toString() !== address) invalidate()
  }
  function checkSession() {
    if (provider.isConnected === false) invalidate()
    accountChanged(provider.publicKey)
    if (!active) throw new Error('Phantom disconnected or account changed. Reconnect to continue.')
  }
  provider.on('accountChanged', accountChanged)
  provider.on('disconnect', invalidate)
  checkSession()

  return {
    address,
    async signMessage(message) {
      checkSession()
      if (signing) throw new Error('Phantom signature already pending')
      if (typeof message !== 'string' || !message.trim()) throw new Error('Expected a text challenge')
      signing = true
      try {
        const signed = await provider.signMessage(new TextEncoder().encode(message), 'utf8')
        if (signed.publicKey) accountChanged(signed.publicKey)
        checkSession()
        if (!(signed.signature instanceof Uint8Array) || signed.signature.length !== 64) {
          throw new Error('Invalid Phantom signature')
        }
        return bytesToHex(signed.signature)
      } finally {
        signing = false
      }
    },
    async disconnect() {
      if (!active) return
      invalidate()
      if (provider.publicKey?.toString() === address) await provider.disconnect()
    }
  }
}

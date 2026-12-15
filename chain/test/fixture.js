import assert from 'node:assert/strict'
import ganache from 'ganache'
import { createClient, custom, getAddress, publicActions, walletActions } from 'viem'
import { compile } from '../src/compile.js'
import { kub, kubTestnet } from '../src/chain.js'

export async function marketFixture(t, chainId = kub.id) {
  const chain = chainId === kubTestnet.id ? kubTestnet : kub
  assert.equal(chain.id, chainId)
  const artifacts = compile()
  const provider = ganache.provider({
    chain: { hardfork: 'istanbul', chainId },
    logging: { quiet: true },
    wallet: { totalAccounts: 3 },
  })
  t.after(() => provider.disconnect())
  const client = createClient({ chain, transport: custom(provider, { retryCount: 0 }), cacheTime: 0 })
    .extend(publicActions)
    .extend(walletActions)
  const [seller, buyer, other] = (await client.getAddresses()).map(address => getAddress(address))
  const gas = { gas: 6_000_000n, gasPrice: 2_000_000_000n, chain: null }

  async function receipt(hash) {
    const result = await client.getTransactionReceipt({ hash })
    assert.equal(result.status, 'success')
    return result
  }
  async function deploy(name, args = []) {
    const { abi, bytecode } = artifacts[name]
    const hash = await client.deployContract({ ...gas, account: seller, abi, bytecode, args })
    return { address: getAddress((await receipt(hash)).contractAddress), abi }
  }
  const usdt = await deploy('MockUSDT')
  const items = await deploy('GameItems', [seller, 'https://example.org/items/'])
  const market = await deploy('ItemMarket', [usdt.address, items.address])
  const read = (contract, functionName, ...args) => client.readContract({ ...contract, functionName, args })
  async function write(account, contract, functionName, ...args) {
    return receipt(await client.writeContract({ ...contract, ...gas, account, functionName, args }))
  }
  return { client, seller, buyer, other, usdt, items, market, read, write, gas }
}

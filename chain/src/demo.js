import ganache from 'ganache';
import { base58 } from '@scure/base';
import { createClient, custom, getAddress, walletActions, publicActions } from 'viem';
import { kubTestnet, requireValue } from './chain.js';

// One simulated SPL collectible for the demo Phantom persona. No network access.
function mockSolana() {
  const mint = base58.encode(crypto.getRandomValues(new Uint8Array(32)));
  const program = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
  const account = (type, info) => ({ owner: program, executable: false, data: { parsed: { type, info } } });
  const holding = owner => account('account', {
    owner, mint, state: 'initialized', tokenAmount: { amount: '1', decimals: 0 }
  });
  return {
    mints: [mint],
    async fetchImpl(_, { body }) {
      const { id, method, params } = JSON.parse(body);
      let result;
      if (method === 'getGenesisHash') result = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
      else if (method === 'getTokenAccountsByOwner') {
        result = { context: { slot: 1 }, value: [{ pubkey: params[0], account: holding(params[0]) }] };
      } else if (method === 'getMultipleAccounts') {
        result = { context: { slot: 1 }, value: [
          account('mint', { isInitialized: true, supply: '1', decimals: 0 }), holding(params[0][1])
        ] };
      } else throw new Error('Unknown demo RPC');
      return Response.json({ jsonrpc: '2.0', id, result });
    }
  };
}

export async function demoNetwork(signer, artifacts) {
  const provider = ganache.provider({
    chain: { chainId: kubTestnet.id, hardfork: 'istanbul' },
    wallet: { totalAccounts: 3 }, logging: { quiet: true }
  });
  const client = createClient({ chain: kubTestnet, transport: custom(provider), cacheTime: 0 })
    .extend(publicActions).extend(walletActions);
  const [issuer, seller, buyer] = (await client.getAddresses()).map(a => getAddress(a));
  const tx = { account: issuer, gas: 6000000n, gasPrice: await client.getGasPrice() };
  async function confirmed(hash) {
    const result = await client.getTransactionReceipt({ hash });
    requireValue(result.status === 'success', 'Demo transaction failed');
    return result.contractAddress;
  }
  async function deploy(name, ...args) {
    return getAddress(await confirmed(await client.deployContract({ ...artifacts[name], ...tx, args })));
  }
  const token = await deploy('MockUSDT');
  const collection = await deploy('GameItems', issuer, '');
  const market = await deploy('ItemMarket', token, collection);
  await confirmed(await client.writeContract({
    ...tx, address: collection, abi: artifacts.GameItems.abi, functionName: 'setClaimSigner', args: [signer.address]
  }));
  const reads = new Set(['eth_call', 'eth_gasPrice', 'eth_getBalance', 'eth_chainId', 'eth_blockNumber',
    'eth_getTransactionReceipt', 'eth_getBlockByNumber', 'eth_getTransactionByHash']);
  async function rpc({ method, params = [] }) {
    if (method === 'eth_sendTransaction') {
      const [order] = params;
      requireValue(order && [buyer, seller].includes(getAddress(order.from))
        && [collection, market, token].includes(getAddress(order.to))
        && order.value === '0x0' && Number(order.chainId) === kubTestnet.id, 'Invalid demo transaction');
      params = [{ ...order, gas: '0x100000' }];
    } else requireValue(reads.has(method), 'Unknown demo method');
    return { result: await provider.request({ method, params }) };
  }
  return {
    client, rpc, solana: mockSolana(), close: () => provider.disconnect(),
    config: { seller, buyer, token, collection, market }
  };
}

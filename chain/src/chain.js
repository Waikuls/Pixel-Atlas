import {
  createPublicClient, defineChain, erc20Abi, formatUnits, getAddress, http,
  isAddress, isHex, zeroAddress
} from 'viem';

export const KUB_USDT = getAddress('0x21cdc3706b8c7b1836df0e533dd884069521350b');
export const kub = defineChain({
  id: 96, name: 'KUB Chain',
  nativeCurrency: { name: 'KUB', symbol: 'KUB', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc.bitkubchain.io'] } },
  blockExplorers: { default: { name: 'KUB Scan', url: 'https://www.kubscan.com' } }
});

export const kubTestnet = defineChain({
  id: 25925, name: 'KUB Testnet', testnet: true,
  nativeCurrency: { name: 'Test KUB', symbol: 'tKUB', decimals: 18 },
  rpcUrls: { default: { http: ['https://rpc-testnet.bitkubchain.io'] } },
  blockExplorers: { default: { name: 'KUB Scan Testnet', url: 'https://testnet.kubscan.com' } }
});

export function publicKub(url, chain = kub) {
  return createPublicClient({
    chain, pollingInterval: 12000,
    transport: http(url || undefined, { batch: true, timeout: 12000, retryCount: 1 })
  });
}

export function requireValue(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}

export function address(value) {
  requireValue(typeof value === 'string' && isAddress(value) && getAddress(value) !== zeroAddress, 'Invalid address');
  return getAddress(value);
}

export function hash(value) {
  requireValue(isHex(value) && value.length === 66, 'Invalid transaction hash');
  return value;
}

export async function chainInfo(client, token) {
  const expected = client.chain?.id ?? kub.id;
  requireValue(expected === kub.id || expected === kubTestnet.id, 'Unsupported KUB chain', 503);
  if (token === null) requireValue(expected === kubTestnet.id, 'Missing USDT contract', 503);
  else token = address(token);
  const [chainId, block, gasPrice, decimals, symbol] = await Promise.all([
    client.getChainId(), client.getBlockNumber({ cacheTime: 0 }), client.getGasPrice(),
    token && client.readContract({ address: token, abi: erc20Abi, functionName: 'decimals' }),
    token && client.readContract({ address: token, abi: erc20Abi, functionName: 'symbol' })
  ]);
  requireValue(chainId === expected, 'Wrong RPC chain', 503);
  const expectedSymbol = expected === kubTestnet.id ? 'MockUSDT' : 'USDT';
  if (token) requireValue(symbol === expectedSymbol && decimals === 6, 'Unexpected USDT metadata', 503);
  return { chainId, block, gasPrice, usdt: token, decimals, symbol };
}

export async function walletBalance(client, info, owner, market) {
  const read = (functionName, args) => info.usdt && client.readContract({
    address: info.usdt, abi: erc20Abi, functionName, args, blockNumber: info.block
  });
  const [native, balance, allowance] = await Promise.all([
    client.getBalance({ address: owner, blockNumber: info.block }),
    read('balanceOf', [owner]), market ? read('allowance', [owner, market]) : null
  ]);
  return {
    owner, block: info.block, kub: formatUnits(native, 18),
    usdt: info.usdt && formatUnits(balance, info.decimals),
    balanceAtomic: balance, allowanceAtomic: allowance
  };
}

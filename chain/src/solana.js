import { base58 } from '@scure/base';
import { requireValue } from './chain.js';

const MAINNET = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
const TOKEN_PROGRAMS = [
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
];
const parsed = { encoding: 'jsonParsed', commitment: 'finalized' };

function decodeKey(value) {
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return null;
  const bytes = base58.decode(value);
  return bytes.length === 32 && bytes.some(b => b !== 0) ? bytes : null;
}

export function solanaKey(value) {
  const bytes = decodeKey(value);
  requireValue(bytes, 'Invalid Solana address');
  return bytes;
}

function mainnetRpc(url, fetchImpl) {
  const signal = AbortSignal.timeout(15000);
  let id = 0;
  return async (method, params = []) => {
    const request = { jsonrpc: '2.0', id: ++id, method, params };
    let response, data;
    try {
      response = await fetchImpl(url, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        signal, redirect: 'error', body: JSON.stringify(request)
      });
      if (response.ok) data = await response.json();
    } catch {
      requireValue(false, 'Solana RPC unavailable', 502);
    }
    requireValue(response.status !== 429, 'Solana RPC rate limited', 503);
    requireValue(data?.jsonrpc === '2.0' && data.id === request.id && !data.error,
      'Invalid Solana RPC response', 502);
    const result = data.result;
    if (method === 'getGenesisHash') {
      requireValue(result === MAINNET, 'Solana Mainnet required', 503);
    } else {
      requireValue(Number.isSafeInteger(result?.context?.slot) && result.context.slot >= 0
        && Array.isArray(result.value), 'Invalid Solana account response', 502);
    }
    return result;
  };
}

function holdsOne(account, owner, mint, program) {
  const data = account?.data?.parsed;
  const info = data?.info;
  return account?.owner === program && account.executable === false && data?.type === 'account'
    && info?.owner === owner && info.mint === mint && ['initialized', 'frozen'].includes(info.state)
    && info.tokenAmount?.amount === '1' && info.tokenAmount.decimals === 0;
}

function isUniqueMint(account, program) {
  const data = account?.data?.parsed;
  const info = data?.info;
  return account?.owner === program && account.executable === false && data?.type === 'mint'
    && info?.isInitialized === true && info.supply === '1' && info.decimals === 0;
}

// Supply and decimals identify candidates. The game selects trusted originals by mint address.
export async function findNfts(owner, {
  rpcUrl = 'https://api.mainnet-beta.solana.com', fetchImpl = fetch, mints = []
} = {}) {
  solanaKey(owner);
  requireValue(Array.isArray(mints), 'Expected Solana mint addresses');
  mints.forEach(solanaKey);
  const allowed = new Set(mints);
  const rpc = mainnetRpc(rpcUrl, fetchImpl);
  await rpc('getGenesisHash');
  const filters = mints.length === 1 ? [{ mint: mints[0] }] : TOKEN_PROGRAMS.map(programId => ({ programId }));
  const candidates = new Map();
  let minContextSlot = 0;
  await Promise.all(filters.map(async filter => {
    const { context, value } = await rpc('getTokenAccountsByOwner', [owner, filter, parsed]);
    minContextSlot = Math.max(minContextSlot, context.slot);
    for (const row of value) {
      const program = row?.account?.owner;
      const mint = row?.account?.data?.parsed?.info?.mint;
      if (!TOKEN_PROGRAMS.includes(program) || (filter.programId && filter.programId !== program)) continue;
      if (allowed.size && !allowed.has(mint)) continue;
      if (!holdsOne(row.account, owner, mint, program) || !decodeKey(mint) || !decodeKey(row.pubkey)) continue;
      candidates.set(mint, { mint, program, account: row.pubkey });
      requireValue(candidates.size <= 500, 'Too many NFT candidates, specify the eligible mints', 503);
    }
  }));

  // Re-read mint and holding together at a single finalized slot, up to 100 keys per call.
  const entries = [...candidates.values()];
  const held = [];
  for (let start = 0; start < entries.length; start += 50) {
    const batch = entries.slice(start, start + 50);
    const keys = batch.flatMap(({ mint, account }) => [mint, account]);
    const { value, context } = await rpc('getMultipleAccounts', [keys, { ...parsed, minContextSlot }]);
    requireValue(context.slot >= minContextSlot && value.length === keys.length, 'Incomplete Solana snapshot', 502);
    batch.forEach(({ mint, program }, index) => {
      if (isUniqueMint(value[2 * index], program) && holdsOne(value[2 * index + 1], owner, mint, program)) {
        held.push(mint);
      }
    });
  }
  return held.sort();
}

export async function checkHolding(owner, mint, options = {}) {
  return (await findNfts(owner, { ...options, mints: [mint] })).includes(mint);
}

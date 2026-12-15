import {
  parseAbi, parseEventLogs, isAddressEqual, erc721Abi, erc20Abi, zeroAddress, formatUnits, toFunctionSelector
} from 'viem';
import { address, requireValue } from './chain.js';

export const marketAbi = parseAbi([
  'function usdt() view returns (address)',
  'function collection() view returns (address)',
  'function nextId() view returns (uint256)',
  'function activeListing(uint256) view returns (uint256)',
  'function listings(uint256) view returns (address seller,uint256 tokenId,uint256 price)',
  'function list(uint256 tokenId,uint256 price) returns (uint256)',
  'function buy(uint256 id)',
  'function cancel(uint256 id)',
  'event Listed(uint256 indexed id,address indexed seller,uint256 indexed tokenId,uint256 price)',
  'event Cancelled(uint256 indexed id)',
  'event Purchased(uint256 indexed id,address indexed buyer,address indexed seller,uint256 tokenId,uint256 price)'
]);

export function uint(value) {
  requireValue(typeof value === 'string' && /^(0|[1-9][0-9]{0,77})$/.test(value)
    && BigInt(value) < 2n ** 256n, 'Expected unsigned integer string');
  return BigInt(value);
}

export async function marketState(client, info, market) {
  requireValue(market, 'Set MARKET_ADDRESS to a deployed ItemMarket', 503);
  const read = (functionName, args = []) => client.readContract({
    abi: marketAbi, address: market, functionName, args, blockNumber: info.block
  });
  const [token, collection, nextId] = await Promise.all([read('usdt'), read('collection'), read('nextId')]);
  requireValue(isAddressEqual(token, info.usdt), 'Market uses another payment token', 503);
  return { market, collection: address(collection), nextId, read };
}

const missingItem = toFunctionSelector('ERC721NonexistentToken(uint256)');

function itemReverted(error) {
  // Ganache wraps ERC-6093 errors in an RPC input error with raw revert data.
  return error.walk?.(e => e.name === 'ContractFunctionRevertedError'
    || (typeof e.data === 'string' && e.data.startsWith(missingItem)));
}

export async function itemState(client, info, state, tokenId) {
  try {
    const [owner, listingId] = await Promise.all([
      client.readContract({
        address: state.collection, abi: erc721Abi, functionName: 'ownerOf',
        args: [tokenId], blockNumber: info.block
      }),
      state.read('activeListing', [tokenId])
    ]);
    const row = listingId ? await listing(client, info, state, listingId) : null;
    return { block: info.block, collection: state.collection, tokenId, owner, listing: row };
  } catch (error) {
    if (itemReverted(error)) {
      requireValue(false, 'Item does not exist or is unavailable', 404);
    }
    throw error;
  }
}

export async function listing(client, info, state, id) {
  const [seller, tokenId, price] = await state.read('listings', [id]);
  if (seller === zeroAddress) return null;
  const item = (functionName) => client.readContract({
    address: state.collection, abi: erc721Abi, functionName, args: [tokenId], blockNumber: info.block
  });
  let active = false;
  try {
    const [owner, approved] = await Promise.all([item('ownerOf'), item('getApproved')]);
    active = isAddressEqual(owner, seller) && isAddressEqual(approved, state.market);
  } catch (error) {
    if (!itemReverted(error)) throw error;
  }
  return { id, seller, tokenId, priceAtomic: price, price: formatUnits(price, info.decimals), active };
}

export async function listPage(client, info, state, cursor, limit) {
  requireValue(limit > 0n && limit <= 20n && cursor > 0n && cursor <= state.nextId, 'Invalid cursor or limit');
  const ids = [];
  let pos = cursor;
  while (pos > 1n && ids.length < Number(limit)) ids.push(--pos);
  const rows = await Promise.all(ids.map(id => listing(client, info, state, id)));
  return { block: info.block, items: rows.filter(row => row?.active), nextCursor: pos > 1n ? pos : null };
}

// A smart wallet may submit through a relayer. Check logs at the actual contracts.
export async function receipt(client, info, state, txHash) {
  let tx;
  try {
    tx = await client.getTransactionReceipt({ hash: txHash });
  } catch (error) {
    if (error.name === 'TransactionReceiptNotFoundError') return { status: 'pending', txHash };
    throw error;
  }
  if (tx.status !== 'success') return { status: 'reverted', txHash };
  const decode = (contract, abi, eventName) => parseEventLogs({
    abi, eventName, strict: true, logs: tx.logs.filter(log => isAddressEqual(log.address, contract))
  }).map(e => e.args);
  const purchases = decode(state.market, marketAbi, 'Purchased');
  const payments = decode(info.usdt, erc20Abi, 'Transfer');
  const transfers = decode(state.collection, erc721Abi, 'Transfer');
  const verified = purchases.filter(p =>
    payments.some(t => t.from === p.buyer && t.to === p.seller && t.value === p.price) &&
    transfers.some(t => t.from === p.seller && t.to === p.buyer && t.tokenId === p.tokenId)
  );
  return {
    txHash, status: 'success', block: tx.blockNumber, purchases: verified,
    listed: decode(state.market, marketAbi, 'Listed'), cancelled: decode(state.market, marketAbi, 'Cancelled')
  };
}

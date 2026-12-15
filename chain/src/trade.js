import { encodeFunctionData, erc20Abi, erc721Abi, isAddressEqual, parseUnits } from 'viem';
import { address, requireValue, walletBalance } from './chain.js';
import { listing, marketAbi, uint } from './market.js';

export function priceUnits(price, decimals) {
  requireValue(typeof price === 'string' && /^(0|[1-9]\d{0,70})(\.\d{1,6})?$/.test(price),
    'Expected USDT price as decimal string, up to six decimal places');
  const value = parseUnits(price, decimals);
  requireValue(value > 0n && value < 2n ** 256n, 'Price out of range');
  return value;
}

// Return only the next transaction. Refresh allowance and ownership after each receipt.
export async function prepare(client, info, state, order) {
  const from = address(order.account);
  const market = state.market;
  function step(action, to, abi, functionName, args) {
    return {
      action, market, collection: state.collection, usdt: info.usdt,
      transaction: { from, to, chainId: info.chainId, value: '0x0', data: encodeFunctionData({ abi, functionName, args }) }
    };
  }
  if (order.action === 'list') {
    const token = uint(order.tokenId);
    const price = priceUnits(order.price, info.decimals);
    const readItem = functionName => client.readContract({
      address: state.collection, abi: erc721Abi, functionName, args: [token], blockNumber: info.block
    });
    const [owner, approved, current] = await Promise.all([
      readItem('ownerOf'), readItem('getApproved'), state.read('activeListing', [token])
    ]);
    requireValue(isAddressEqual(owner, from), 'Only owner can list', 409);
    if (current) {
      const [seller] = await state.read('listings', [current]);
      requireValue(!isAddressEqual(seller, from), 'Cancel your previous listing first', 409);
    }
    if (!isAddressEqual(approved, market)) return step('approveItem', state.collection, erc721Abi, 'approve', [market, token]);
    return step('list', market, marketAbi, 'list', [token, price]);
  }
  requireValue(['buy', 'cancel'].includes(order.action), 'Unknown action');
  const id = uint(order.id);
  const item = await listing(client, info, state, id);
  requireValue(item, 'Listing closed or missing', 404);
  if (order.action === 'cancel') {
    requireValue(isAddressEqual(item.seller, from), 'Only seller can cancel', 409);
    return step('cancel', market, marketAbi, 'cancel', [id]);
  }
  requireValue(item.active && !isAddressEqual(item.seller, from), 'Listing is unavailable to this buyer', 409);
  requireValue(priceUnits(order.price, info.decimals) === item.priceAtomic, 'Price mismatch', 409);
  const funds = await walletBalance(client, info, from, market);
  requireValue(funds.balanceAtomic >= item.priceAtomic, 'Insufficient USDT', 409);
  if (funds.allowanceAtomic < item.priceAtomic) {
    const reset = funds.allowanceAtomic > 0n;
    return step(reset ? 'resetUSDT' : 'approveUSDT', info.usdt, erc20Abi, 'approve', [market, reset ? 0n : item.priceAtomic]);
  }
  return step('buy', market, marketAbi, 'buy', [id]);
}

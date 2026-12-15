import { address, hash, chainInfo, walletBalance, requireValue } from './chain.js';
import { listing, listPage, marketState, receipt, uint, itemState } from './market.js';
import { prepare, priceUnits } from './trade.js';

function verifyTrade(order, step, result, decimals) {
  requireValue(result.status === 'success', 'Transaction has not succeeded');
  if (step === 'list') {
    requireValue(result.listed.some(e => e.seller === order.account && e.tokenId === uint(order.tokenId)
      && e.price === priceUnits(order.price, decimals)), 'Listing event missing');
  } else if (step === 'cancel') {
    requireValue(result.cancelled.some(e => e.id === uint(order.id)), 'Cancellation event missing');
  } else if (step === 'buy') {
    requireValue(result.purchases.some(e => e.id === uint(order.id) && e.buyer === order.account
      && e.price === priceUnits(order.price, decimals)), 'Payment and item transfer not verified');
  }
}

export function gameClient(client, token, contract) {
  const market = contract ? address(contract) : null;
  const info = () => chainInfo(client, token);
  const busy = new Set();

  async function context() {
    const network = await info();
    return { network, state: await marketState(client, network, market) };
  }

  async function trade(wallet, input, onProgress = () => {}) {
    const order = { ...input, account: address(wallet.address) };
    requireValue(!busy.has(order.account), 'Trade already in progress');
    busy.add(order.account);
    const sent = new Set();
    let txHash;
    try {
      for (;;) {
        const { network, state } = await context();
        const { action, transaction } = await prepare(client, network, state, order);
        requireValue(!sent.has(action), 'Approval not reflected. Check the receipt before continuing.');
        sent.add(action);
        onProgress({ action, status: 'awaiting_wallet' });
        txHash = await wallet.send(transaction);
        onProgress({ action, status: 'pending', txHash });
        await client.waitForTransactionReceipt({ hash: txHash, timeout: 180000, checkReplacement: false });
        const result = await receipt(client, network, state, txHash);
        verifyTrade(order, action, result, network.decimals);
        onProgress({ action, status: 'confirmed', txHash });
        if (action === order.action) return result;
        txHash = undefined;
      }
    } catch (error) {
      if (txHash) throw Object.assign(new Error(error.message, { cause: error }), { txHash });
      throw error;
    } finally {
      busy.delete(order.account);
    }
  }

  return {
    info, trade,
    async balance(owner) {
      return walletBalance(client, await info(), address(owner), market);
    },
    async item(tokenId) {
      const { network, state } = await context();
      return itemState(client, network, state, uint(tokenId));
    },
    async listings({ cursor, limit = '10' } = {}) {
      const { network, state } = await context();
      const start = cursor === undefined ? state.nextId : uint(String(cursor));
      return listPage(client, network, state, start, uint(String(limit)));
    },
    async listing(id) {
      const { network, state } = await context();
      return listing(client, network, state, uint(id));
    },
    async receipt(txHash) {
      const { network, state } = await context();
      return receipt(client, network, state, hash(txHash));
    }
  };
}

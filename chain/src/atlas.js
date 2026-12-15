import {
  bytesToHex, createPublicClient, custom, encodeFunctionData, erc20Abi, erc721Abi,
  parseAbi, parseEventLogs, zeroAddress
} from 'viem';
import { base58 } from '@scure/base';
import { kubTestnet, publicKub, requireValue, walletBalance, chainInfo } from './chain.js';
import { gameClient } from './game.js';
import { marketState, listPage } from './market.js';
import { connectKubWallet } from './wallet.js';
import { connectPhantom } from './phantom.js';
import { solanaKey } from './solana.js';
import { claimAbi, claimMessage, rewardId } from './claim.js';

const mintAbi = parseAbi(['function mint(address to, uint256 amount)']);
const enumerable = parseAbi(['function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)']);
const reward = id => id >= (1n << 255n);
const actions = {
  approveItem: 'Approve Sol Crown for sale', list: 'List for sale', cancel: 'Cancel listing',
  resetUSDT: 'Reset spending limit', approveUSDT: 'Approve purchase amount', buy: 'Buy',
  claim: 'Claim Sol Crown', faucet: 'Get 100 MockUSDT'
};

export async function request(path, body) {
  const response = await fetch(path, body && {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The server could not complete the request.');
  return data;
}

// Browser-only, ephemeral, separate from any installed wallet.
async function demoPhantom() {
  const pair = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
  const publicKey = base58.encode(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  return {
    isPhantom: true, publicKey, on() {}, removeListener() {}, disconnect() {},
    connect: () => ({ publicKey }),
    async signMessage(data) {
      return { publicKey, signature: new Uint8Array(await crypto.subtle.sign('Ed25519', pair.privateKey, data)) };
    }
  };
}

async function inventory(client, config, owner) {
  const info = await chainInfo(client, config.token);
  const balance = await walletBalance(client, info, owner, config.market);
  const result = { kub: balance.kub, usdt: balance.usdt ?? '0', owned: [], listings: [] };
  if (!config.market) return result;
  const state = await marketState(client, info, config.market);
  requireValue(config.collection === state.collection, 'This market uses a different NFT collection.');
  const read = (abi, functionName, args) => client.readContract({
    address: state.collection, blockNumber: info.block, abi, functionName, args
  });
  const count = await read(erc721Abi, 'balanceOf', [owner]);
  for (let i = 0n; i < count; i += 20n) {
    const ids = await Promise.all(Array.from({ length: Math.min(20, Number(count - i)) }, (_, j) =>
      read(enumerable, 'tokenOfOwnerByIndex', [owner, i + BigInt(j)])));
    result.owned.push(...await Promise.all(ids.filter(reward).map(async id => {
      const listed = await state.read('activeListing', [id]);
      const mine = listed && (await state.read('listings', [listed]))[0] === owner;
      return { tokenId: String(id), listingId: mine ? String(listed) : null };
    })));
  }
  let cursor = state.nextId;
  while (cursor && cursor > 1n && result.listings.length < 20) {
    const page = await listPage(client, info, state, cursor, 20n);
    for (const { id, seller, price, tokenId } of page.items) {
      if (reward(tokenId)) result.listings.push({ id: String(id), seller, price, tokenId: String(tokenId) });
      if (result.listings.length === 20) break;
    }
    cursor = page.nextCursor;
  }
  return result;
}

export async function openSession(onInvalidated = () => {}, onProgress = () => {}) {
  const config = await request('/config');
  const { mode, collection, chainId, market, token } = config;
  const demo = mode === 'demo';
  requireValue((demo || mode === 'testnet') && chainId === kubTestnet.id, 'Only KUB Testnet is supported.');
  const rpc = async ({ method, params }) => (await request('/rpc', { method, params })).result;
  const client = demo ? createPublicClient({
    chain: kubTestnet, transport: custom({ request: rpc }, { retryCount: 0 }), cacheTime: 0, pollingInterval: 150
  }) : publicKub(undefined, kubTestnet);
  const game = gameClient(client, token, market);
  let wallet, phantom, inactive = false;
  function invalidate() {
    if (inactive) return;
    inactive = true;
    onInvalidated();
    void Promise.allSettled([wallet?.disconnect(), phantom?.disconnect()]);
  }
  function progress({ action, status, txHash }) {
    if (txHash) session.lastHash = txHash;
    const labels = { awaiting_wallet: 'Confirm in wallet', pending: 'Pending', confirmed: 'Confirmed' };
    onProgress(actions[action] + ' · ' + labels[status]);
  }
  async function send(action, to, abi, functionName, args, validate) {
    requireValue(!inactive && session.ready && wallet, 'Reconnect your wallet.');
    progress({ action, status: 'awaiting_wallet' });
    const txHash = await wallet.send({ to, chainId, data: encodeFunctionData({ abi, functionName, args }) });
    progress({ action, status: 'pending', txHash });
    const tx = await client.waitForTransactionReceipt({ hash: txHash, timeout: 180000, checkReplacement: false });
    const events = (abi, eventName) => parseEventLogs({
      abi, eventName, strict: true, logs: tx.logs.filter(log => log.address.toLowerCase() === to.toLowerCase())
    }).map(event => event.args);
    requireValue(tx.status === 'success' && validate(events), 'Could not verify the transaction. Check its status before retrying.');
    progress({ action, status: 'confirmed', txHash });
    return tx;
  }
  const session = {
    mode, ready: Boolean(token && collection && market), lastHash: null,
    async connectKub(role) {
      requireValue(!inactive && !wallet, 'Reconnect your wallet.');
      const address = role === 'buyer' ? config.buyer : config.seller;
      const provider = demo ? {
        on() {}, removeListener() {},
        request: input => ['eth_requestAccounts', 'eth_accounts'].includes(input.method) ? [address] : rpc(input)
      } : undefined;
      wallet = await connectKubWallet({ chain: kubTestnet, provider, onDisconnect: invalidate });
      return wallet.address;
    },
    async connectPhantom() {
      requireValue(!inactive && !phantom, 'Reconnect Phantom.');
      phantom = await connectPhantom({ provider: demo ? await demoPhantom() : undefined, onDisconnect: invalidate });
      return phantom.address;
    },
    nfts: () => request('/solana/nfts/' + phantom.address),
    refresh: () => inventory(client, config, wallet.address),
    trade: input => game.trade(wallet, input, progress),
    async faucet() {
      const amount = 100000000n;
      return send('faucet', token, mintAbi, 'mint', [wallet.address, amount], events =>
        events(erc20Abi, 'Transfer').some(e => e.from === zeroAddress && e.to === wallet.address && e.value === amount));
    },
    async claim(mint) {
      const owner = phantom.address, recipient = wallet.address;
      const input = { owner, recipient, mint };
      const { message, nonce, expires } = await request('/solana/challenge', input);
      const now = Math.floor(Date.now() / 1000);
      requireValue(expires > now && expires <= now + 150 &&
        message === claimMessage({ ...input, collection, chainId, expires, nonce }), 'The claim message is invalid or expired.');
      onProgress('Sign in Phantom · Your NFT stays on Solana');
      const signature = await phantom.signMessage(message);
      const permit = await request('/solana/verify', { nonce, signature });
      requireValue(permit.recipient === recipient && permit.mint === mint, 'The recipient or mint does not match your claim.');
      const key = bytesToHex(solanaKey(mint)), id = rewardId(key);
      await send('claim', collection, claimAbi, 'claimSolana', [key, BigInt(permit.deadline), permit.signature], events =>
        events(claimAbi, 'SolanaClaimed').some(e => e.mint === key && e.recipient === recipient && e.tokenId === id)
        && events(erc721Abi, 'Transfer').some(e => e.from === zeroAddress && e.to === recipient && e.tokenId === id));
      const item = await game.item(String(id));
      requireValue(item.collection === collection && item.owner === recipient, 'Sol Crown was not found in this wallet.');
      return item;
    },
    async disconnect() {
      inactive = true;
      await Promise.allSettled([wallet?.disconnect(), phantom?.disconnect()]);
    }
  };
  return session;
}

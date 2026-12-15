import { randomBytes } from 'node:crypto';
import { ed25519 } from '@noble/curves/ed25519';
import { bytesToHex, hexToBytes, stringToBytes } from 'viem';
import { address, requireValue } from './chain.js';
import { claimAbi, claimMessage, claimTypedData } from './claim.js';
import { checkHolding, findNfts, solanaKey } from './solana.js';

const now = () => Math.floor(Date.now() / 1000);
const mintHex = mint => bytesToHex(solanaKey(mint));

export function createVerifier({ client, collection, chainId, signer, solana = {} }) {
  const allowed = new Set(solana.mints ?? []);
  const enabled = Boolean(allowed.size && signer && collection && client && chainId);
  // shortcut: a single API process owns challenges, use shared atomic consumption before scaling out.
  const pending = new Map();

  async function available(mints) {
    const read = (functionName, ...args) => client.readContract({
      address: collection, abi: claimAbi, functionName, args
    });
    const [network, activeSigner] = await Promise.all([client.getChainId(), read('claimSigner')]);
    requireValue(network === chainId, 'Wrong RPC chain', 503);
    requireValue(activeSigner === signer.address, 'Claim signer not active', 503);
    const result = [];
    for (let i = 0; i < mints.length; i += 50) {
      const batch = mints.slice(i, i + 50);
      const used = await Promise.all(batch.map(mint => read('claimed', mintHex(mint))));
      result.push(...batch.filter((_, index) => used[index] === false));
    }
    return result;
  }

  async function nfts(owner) {
    const found = await findNfts(owner, solana);
    const mints = enabled && found.length ? await available(found) : found;
    return { mints, eligible: enabled && mints.length > 0 };
  }

  async function challenge({ owner, mint, recipient }) {
    requireValue(enabled, 'Solana claims not configured', 503);
    requireValue(allowed.has(mint), 'Ineligible Solana mint', 403);
    solanaKey(owner);
    recipient = address(recipient);
    requireValue((await available([mint])).length, 'Mint already claimed', 409);
    const time = now();
    for (const [key, item] of pending) if (item.expires <= time) pending.delete(key);
    requireValue(pending.size < 1024, 'Too many pending challenges', 429);
    const nonce = randomBytes(16).toString('hex');
    const expires = time + 120;
    const message = claimMessage({ owner, mint, recipient, chainId, collection, nonce, expires });
    pending.set(nonce, { owner, mint, recipient, expires, message });
    return { nonce, message, expires };
  }

  async function verify({ nonce, signature }) {
    const request = pending.get(nonce);
    requireValue(request && request.expires > now(), 'Missing or expired challenge', 409);
    const { owner, mint, recipient, message, expires } = request;
    requireValue(typeof signature === 'string' && /^0x[\da-fA-F]{128}$/.test(signature) &&
      ed25519.verify(hexToBytes(signature), stringToBytes(message), solanaKey(owner), { zip215: false }),
      'Invalid Phantom signature', 403);
    pending.delete(nonce);
    requireValue(await checkHolding(owner, mint, solana), 'NFT not held by this wallet', 403);
    requireValue((await available([mint])).length, 'Mint already claimed', 409);
    requireValue(expires > now(), 'Expired challenge', 409);
    const deadline = now() + 120;
    const typed = claimTypedData({ chainId, collection, recipient, mint: mintHex(mint), deadline });
    return { mint, recipient, deadline, signature: await signer.signTypedData(typed) };
  }

  return { nfts, challenge, verify };
}

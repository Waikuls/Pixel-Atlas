import { isHash, keccak256, parseAbi, zeroHash } from 'viem';
import { address, kub, requireValue } from './chain.js';
import { solanaKey } from './solana.js';

export const claimAbi = parseAbi([
  'function claimSigner() view returns (address)',
  'function claimed(bytes32) view returns (bool)',
  'function setClaimSigner(address signer)',
  'function claimSolana(bytes32 solanaMint, uint256 deadline, bytes signature)',
  'event ClaimSignerChanged(address indexed signer)',
  'event SolanaClaimed(bytes32 indexed mint, address indexed recipient, uint256 indexed tokenId)'
]);

export function claimMessage({ owner, mint, recipient, chainId, collection, nonce, expires }) {
  solanaKey(owner);
  solanaKey(mint);
  requireValue(Number.isSafeInteger(chainId) && Number.isSafeInteger(expires) &&
    typeof nonce === 'string' && /^[a-f0-9]{32}$/.test(nonce), 'Invalid claim challenge');
  return [
    'Pixel War | Authorize one KUB skin claim',
    'Your NFT stays on Solana. This signature authorizes the recipient below.',
    'Solana owner ' + owner, 'Solana mint ' + mint,
    'KUB recipient ' + address(recipient), 'KUB chain ID ' + chainId,
    'KUB collection ' + address(collection), 'Nonce ' + nonce,
    'Expires ' + new Date(expires * 1000).toISOString()
  ].join('\n');
}

export function claimTypedData({ collection, recipient, mint, deadline, chainId = kub.id }) {
  requireValue(isHash(mint) && mint !== zeroHash, 'Invalid Solana mint');
  return {
    domain: { name: 'Pixel War Items', version: '1', chainId, verifyingContract: address(collection) },
    types: {
      SolanaClaim: [
        { name: 'recipient', type: 'address' },
        { name: 'mint', type: 'bytes32' },
        { name: 'deadline', type: 'uint256' }
      ]
    },
    primaryType: 'SolanaClaim',
    message: { recipient: address(recipient), mint, deadline }
  };
}

export function rewardId(mint) {
  requireValue(isHash(mint) && mint !== zeroHash, 'Invalid Solana mint');
  return BigInt(keccak256(mint)) | (1n << 255n);
}

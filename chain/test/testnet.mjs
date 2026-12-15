import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bytesToHex, decodeAbiParameters, encodeDeployData, getContractAddress, toHex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { compile } from '../src/compile.js';
import { kubTestnet, publicKub } from '../src/chain.js';
import { claimTypedData, rewardId } from '../src/claim.js';

const content = readFileSync(new URL('./Trial.sol', import.meta.url), 'utf8');
const { Trial } = compile({ 'Trial.sol': { content } });
const client = publicKub(process.env.KUB_TESTNET_RPC, kubTestnet);
const [chainId, block] = await Promise.all([client.getChainId(), client.getBlock()]);
assert.equal(chainId, 25925);
const from = privateKeyToAccount(generatePrivateKey()).address;
const signer = privateKeyToAccount(generatePrivateKey());
const recipient = getContractAddress({ from, nonce: 0n });
const collection = getContractAddress({ from: recipient, nonce: 2n });
const mint = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
const deadline = block.timestamp + 120n;
const signature = await signer.signTypedData(claimTypedData({ collection, recipient, chainId, mint, deadline }));
const data = encodeDeployData({ ...Trial, args: [signer.address, mint, deadline, signature] });
const raw = await client.request({ method: 'eth_call', params: [{ from, data }, toHex(block.number)] });
const values = decodeAbiParameters([{ type: 'uint256' }, { type: 'uint256' }, { type: 'uint256' }], raw);
assert.deepEqual(values, [rewardId(mint), 10250000n, 89750000n]);
console.log('Read-only KUB Testnet simulation passed', { chainId, block: String(block.number),
  mockSeller: '10.25', mockBuyer: '89.75', duplicateBlocked: true, owner: 'buyer', persisted: false });

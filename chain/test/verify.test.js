import assert from 'node:assert/strict';
import test from 'node:test';
import { ed25519 } from '@noble/curves/ed25519';
import { base58 } from '@scure/base';
import { bytesToHex, stringToBytes, zeroAddress } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { kubTestnet } from '../src/chain.js';
import { claimMessage, rewardId } from '../src/claim.js';
import { createVerifier } from '../src/verify.js';
import { marketFixture } from './fixture.js';

const key = ed25519.utils.randomPrivateKey();
const owner = base58.encode(ed25519.getPublicKey(key));
const mint = base58.encode(new Uint8Array(32).fill(2));
const pubkey = base58.encode(new Uint8Array(32).fill(3));
const sign = message => bytesToHex(ed25519.sign(stringToBytes(message), key));

function mockSolana() {
  const program = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
  const parsed = (type, info) => ({ owner: program, executable: false, data: { parsed: { type, info } } });
  const nft = parsed('mint', { supply: '1', decimals: 0, isInitialized: true });
  const account = parsed('account', { mint, owner, state: 'initialized', tokenAmount: { amount: '1', decimals: 0 } });
  const fetchImpl = async (_, { body }) => {
    const { id, method, params } = JSON.parse(body);
    const rows = params[1]?.programId && params[1].programId !== program ? [] : [{ pubkey, account }];
    const result = method === 'getGenesisHash' ? '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
      : { context: { slot: 75 }, value: method === 'getTokenAccountsByOwner' ? rows : [nft, account] };
    return Response.json({ jsonrpc: '2.0', id, result });
  };
  return { fetchImpl, holding: account.data.parsed.info };
}

test('empty allowlist allows discovery only', async () => {
  const verifier = createVerifier({ solana: mockSolana() });
  assert.deepEqual(await verifier.nfts(owner), { mints: [mint], eligible: false });
  await assert.rejects(verifier.challenge({ owner, mint }), { status: 503 });
});

test('a Phantom proof issues one redeemable KUB Testnet permit and filters redeemed mints', async t => {
  const chainId = kubTestnet.id;
  const { client, items, seller, buyer, read, write } = await marketFixture(t, chainId);
  const signer = privateKeyToAccount(generatePrivateKey());
  const collection = items.address;
  const solana = { ...mockSolana(), mints: [mint] };
  const config = { client, signer, collection, chainId, solana };
  const request = { owner, mint, recipient: buyer };
  const { nfts, challenge, verify } = createVerifier(config);
  await assert.rejects(challenge(request), /signer not active/);
  await write(seller, items, 'setClaimSigner', signer.address);
  await assert.rejects(createVerifier({ ...config, chainId: 96 }).challenge(request), /Wrong RPC chain/);
  await assert.rejects(challenge({ ...request, mint: pubkey }), /Ineligible/);
  await assert.rejects(challenge({ ...request, recipient: zeroAddress }), /Invalid address/);
  assert.deepEqual(await nfts(owner), { mints: [mint], eligible: true });

  const first = await challenge(request);
  const proof = { nonce: first.nonce, signature: sign(first.message) };
  solana.holding.owner = pubkey;
  await assert.rejects(verify(proof), /not held/);
  solana.holding.owner = owner;
  await assert.rejects(verify(proof), /expired challenge/);

  const { nonce, expires, message } = await challenge(request);
  assert.equal(message, claimMessage({ ...request, collection, chainId, nonce, expires }));
  for (const value of [owner, mint, buyer, collection, String(chainId), nonce]) assert.ok(message.includes(value));
  const tampered = sign(message.replace(buyer, seller));
  for (const signature of [null, '0x01', proof.signature, tampered]) {
    await assert.rejects(verify({ nonce, signature }), /Invalid Phantom signature/);
  }
  const pending = await challenge(request);
  const signed = { nonce, signature: sign(message) };
  const permit = verify(signed);
  await assert.rejects(verify(signed), /expired challenge/);
  const token = bytesToHex(base58.decode(mint));
  const result = await permit;
  assert.equal(result.mint, mint);
  assert.equal(result.recipient, buyer);
  await write(buyer, items, 'claimSolana', token, result.deadline, result.signature);
  assert.equal(await read(items, 'ownerOf', rewardId(token)), buyer);
  assert.deepEqual(await nfts(owner), { mints: [], eligible: false });
  await assert.rejects(challenge(request), /already claimed/);
  await assert.rejects(verify({ nonce: pending.nonce, signature: sign(pending.message) }), /already claimed/);
});

test('expired challenges and a changed claim signer cannot issue permits', async t => {
  const signer = privateKeyToAccount(generatePrivateKey());
  let active = signer.address;
  const client = {
    getChainId: async () => kubTestnet.id,
    readContract: async ({ functionName }) => functionName === 'claimSigner' ? active : false
  };
  const verifier = createVerifier({
    signer, collection: signer.address, chainId: kubTestnet.id, client, solana: { ...mockSolana(), mints: [mint] }
  });
  const input = { owner, mint, recipient: signer.address };
  const first = await verifier.challenge(input);
  const second = await verifier.challenge(input);
  active = zeroAddress;
  await assert.rejects(verifier.verify({ nonce: first.nonce, signature: sign(first.message) }), /signer not active/);
  t.mock.method(Date, 'now', () => second.expires * 1000);
  await assert.rejects(verifier.verify({ nonce: second.nonce, signature: sign(second.message) }), /expired challenge/);
});

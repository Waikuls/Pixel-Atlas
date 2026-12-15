import assert from 'node:assert/strict';
import test from 'node:test';
import { parseEventLogs, zeroAddress, zeroHash } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { claimAbi, claimTypedData, rewardId } from '../src/claim.js';
import { marketFixture } from './fixture.js';

test('Solana reward is recipient-bound, time-limited and single-use across transfers', async t => {
  const { client, items, seller, buyer, other, read, write } = await marketFixture(t);
  const collection = { address: items.address, abi: claimAbi };
  const signer = privateKeyToAccount(generatePrivateKey());
  const mint = '0x' + '0a'.repeat(32);
  const deadline = (await client.getBlock()).timestamp + 120n;
  const claim = { collection: items.address, recipient: buyer, mint, deadline };
  const typed = claimTypedData(claim);
  const signature = await signer.signTypedData(typed);
  const tokenId = rewardId(mint);

  function reject(account, args) {
    return assert.rejects(client.simulateContract({
      ...collection, account, functionName: 'claimSolana', args
    }), /revert/i);
  }

  await reject(buyer, [mint, deadline, signature]);
  await assert.rejects(client.simulateContract({
    ...collection, account: other, functionName: 'setClaimSigner', args: [other]
  }), /revert/i);
  await write(seller, collection, 'setClaimSigner', signer.address);
  assert.equal(await read(collection, 'claimSigner'), signer.address);
  await assert.rejects(client.simulateContract({
    ...items, account: seller, functionName: 'mint', args: [seller, tokenId]
  }), /revert/i);
  await write(seller, items, 'mint', seller, (1n << 255n) - 1n);

  const expired = claimTypedData({ ...claim, deadline: deadline - 121n });
  await reject(buyer, [mint, expired.message.deadline, await signer.signTypedData(expired)]);
  await reject(other, [mint, deadline, signature]);
  await reject(buyer, [mint, deadline + 1n, signature]);
  await reject(buyer, ['0x' + 'ff'.repeat(32), deadline, signature]);
  await reject(buyer, [zeroHash, deadline, await signer.signTypedData({
    ...typed, message: { ...typed.message, mint: zeroHash }
  })]);
  await reject(buyer, [mint, deadline, await signer.signTypedData(claimTypedData({ ...claim, collection: other }))]);
  await reject(buyer, [mint, deadline, await signer.signTypedData({
    ...typed, domain: { ...typed.domain, chainId: 1 }
  })]);
  const wrongSigner = privateKeyToAccount(generatePrivateKey());
  await reject(buyer, [mint, deadline, await wrongSigner.signTypedData(typed)]);
  assert.equal(await read(collection, 'claimed', mint), false);

  const result = await write(buyer, collection, 'claimSolana', mint, deadline, signature);
  const events = parseEventLogs({ abi: claimAbi, eventName: 'SolanaClaimed', logs: result.logs });
  assert.deepEqual(events.map(e => e.args), [{ mint, recipient: buyer, tokenId }]);
  assert.equal(await read(items, 'ownerOf', tokenId), buyer);
  assert.equal(await read(collection, 'claimed', mint), true);
  await write(buyer, items, 'transferFrom', buyer, other, tokenId);
  assert.equal(await read(items, 'ownerOf', tokenId), other);
  await reject(buyer, [mint, deadline, signature]);
  const secondPermit = await signer.signTypedData(claimTypedData({ ...claim, recipient: other }));
  await reject(other, [mint, deadline, secondPermit]);
  await write(seller, collection, 'setClaimSigner', zeroAddress);
  assert.equal(await read(collection, 'claimSigner'), zeroAddress);
});

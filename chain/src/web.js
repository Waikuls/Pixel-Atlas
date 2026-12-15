import { KUB_USDT, publicKub, kub, kubTestnet } from './chain.js';
import { gameClient } from './game.js';
export { connectKubWallet } from './wallet.js';
export { connectPhantom } from './phantom.js';
export { kub, kubTestnet };
export { openSession } from './atlas.js';
export { setup } from './setup.js';

export function createGameChain({ market, rpcUrl, chain = kub, token = null } = {}) {
  if (chain.id === kubTestnet.id) return gameClient(publicKub(rpcUrl, kubTestnet), token, market);
  if (chain.id !== kub.id) throw new Error('Unsupported KUB chain');
  return gameClient(publicKub(rpcUrl, kub), KUB_USDT, market);
}

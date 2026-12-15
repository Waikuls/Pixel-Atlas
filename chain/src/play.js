import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { api } from './server.js';
import { address, requireValue, kubTestnet, publicKub, chainInfo } from './chain.js';
import { claimAbi } from './claim.js';
import { createVerifier } from './verify.js';
import { solanaKey } from './solana.js';
import { marketState } from './market.js';

const file = name => new URL(name, import.meta.url);
const names = ['MockUSDT', 'GameItems', 'ItemMarket'];

export async function gameServer({ demo = false, env = process.env } = {}) {
  const files = new Map();
  function serve(path, type, fileName) {
    const content = readFileSync(file(fileName));
    files.set(path, { content, type: type + '; charset=utf-8' });
    return content;
  }
  const html = 'pixel-atlas-provinces.html';
  const game = ['../../' + html, '../../Pixel-Atlas/' + html, '../' + html].find(p => existsSync(file(p)));
  if (game) files.set('/', {
    type: 'text/html; charset=utf-8',
    get content() { return readFileSync(file(game)); }
  });
  serve('/atlas.js', 'text/javascript', '../dist/kub-game.js');
  serve('/setup', 'text/html', './setup.html');
  const artifacts = {};
  for (const name of names) {
    const path = '/artifacts/' + name + '.json';
    artifacts[name] = JSON.parse(serve(path, 'application/json', '..' + path));
  }

  const signer = privateKeyToAccount(!demo && env.CLAIM_SIGNER_KEY || generatePrivateKey());
  const local = demo ? await (await import('./demo.js')).demoNetwork(signer, artifacts) : null;
  const client = local?.client ?? publicKub(env.KUB_TESTNET_RPC, kubTestnet);
  const solana = local?.solana ?? {
    rpcUrl: env.SOLANA_RPC_URL,
    mints: (env.SOLANA_NFT_MINTS || '').split(',').map(s => s.trim()).filter(Boolean)
  };
  solana.mints.forEach(solanaKey);
  const config = {
    mode: demo ? 'demo' : 'testnet', chainId: kubTestnet.id,
    signer: signer.address, mintCount: solana.mints.length,
    token: null, collection: null, market: null, ...local?.config
  };
  const verifier = () => createVerifier({ client, signer, solana, chainId: config.chainId, collection: config.collection });
  const site = { config, files, verifier: verifier(), rpc: local?.rpc };
  if (!demo) {
    site.setup = async (data, restoring = false) => {
      const token = address(data.token), market = address(data.market), collection = address(data.collection);
      const network = await chainInfo(client, token);
      const state = await marketState(client, network, market);
      requireValue(state.collection === collection, 'Collection mismatch', 409);
      const active = await client.readContract({ address: collection, abi: claimAbi, functionName: 'claimSigner' });
      if (!restoring) requireValue(active === signer.address, 'Claim signer mismatch', 409);
      requireValue(!config.market || (config.market === market && config.token === token && config.collection === collection),
        'Testnet deployment already configured', 409);
      Object.assign(config, { token, collection, market });
      site.verifier = verifier();
      return config;
    };
    if (env.MARKET_ADDRESS) await site.setup({
      market: env.MARKET_ADDRESS, token: env.MOCK_USDT_ADDRESS, collection: env.GAME_ITEMS_ADDRESS
    }, true);
  }
  const server = api({ client, token: config.token, market: config.market, site });
  if (local) server.once('close', local.close);
  return server;
}

if (pathToFileURL(process.argv[1] || '').href === import.meta.url) {
  const demo = process.argv.includes('--demo');
  const server = await gameServer({ demo });
  server.listen(Number(process.env.PORT || (demo ? 3961 : 3962)), '127.0.0.1', () => {
    console.log((demo ? 'Local simulation' : 'KUB Testnet') + ' http://127.0.0.1:' + server.address().port);
  });
}

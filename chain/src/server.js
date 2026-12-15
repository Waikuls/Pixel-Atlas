import { createServer } from 'node:http';
import { KUB_USDT, chainInfo, walletBalance, address, hash, requireValue } from './chain.js';
import { marketState, listing, listPage, receipt, uint, itemState } from './market.js';
import { prepare } from './trade.js';

async function readOrder(req) {
  requireValue(req.headers['content-type']?.split(';')[0] === 'application/json', 'Expected application/json', 415);
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    requireValue(body.length <= 4096, 'Request too large', 413);
  }
  let order;
  try { order = JSON.parse(body); } catch { requireValue(false, 'Invalid JSON'); }
  requireValue(order && typeof order === 'object' && !Array.isArray(order), 'Expected order');
  return order;
}

export function api({ client, market, token = KUB_USDT, origin, site }) {
  let marketAddress = market ? address(market) : null;
  async function route(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname;
    const params = Object.fromEntries(url.searchParams);
    const isOrder = path === '/market/prepare';
    if (site) {
      requireValue(['localhost', '127.0.0.1'].includes(req.headers.host?.split(':')[0]), 'Local use only', 403);
      if (req.method === 'POST') {
        requireValue(!req.headers.origin || req.headers.origin === 'http://' + req.headers.host, 'Origin rejected', 403);
        if (path === '/setup' && site.setup) {
          const config = await site.setup(await readOrder(req));
          marketAddress = config.market;
          token = config.token;
          return { ready: true };
        }
        if (path === '/rpc' && site.rpc) return site.rpc(await readOrder(req));
        if (path === '/solana/challenge') return site.verifier.challenge(await readOrder(req));
        if (path === '/solana/verify') return site.verifier.verify(await readOrder(req));
      }
      if (req.method === 'GET') {
        if (path === '/config') return site.config;
        if (path.startsWith('/solana/nfts/')) return site.verifier.nfts(path.slice('/solana/nfts/'.length));
        if (site.files.has(path)) {
          const { type, content } = site.files.get(path);
          res.setHeader('Content-Type', type);
          res.end(content);
          return;
        }
      }
    }
    requireValue(req.method === (isOrder ? 'POST' : 'GET'), 'Method not allowed', 405);
    if (path === '/' || path === '/api') return { name: 'KUB Market API', endpoints: [
      'GET /chain', 'GET /wallet/:address', 'GET /items/:tokenId', 'GET /market', 'GET /market/:id',
      'POST /market/prepare', 'GET /receipts/:hash',
      ...(site ? ['GET /config', 'GET /solana/nfts/:owner', 'POST /solana/challenge', 'POST /solana/verify'] : [])
    ] };
    const match = /^\/(chain|wallet|items|market|receipts)(?:\/([^/]+))?$/.exec(path);
    requireValue(match, 'Endpoint not found', 404);
    const [, resource, key] = match;
    const order = isOrder ? await readOrder(req) : null;
    if (resource === 'chain') requireValue(!key, 'Endpoint not found', 404);
    if (resource === 'wallet') address(key);
    if (resource === 'receipts') hash(key);
    if (resource === 'items') uint(key);
    if (resource === 'market' && key && !isOrder) uint(key);
    const info = await chainInfo(client, token);
    if (resource === 'chain') return { ...info, market: marketAddress };
    if (resource === 'wallet') return walletBalance(client, info, address(key), marketAddress);
    const state = await marketState(client, info, marketAddress);
    if (resource === 'items') return itemState(client, info, state, uint(key));
    if (resource === 'receipts') return receipt(client, info, state, key);
    if (isOrder) return prepare(client, info, state, order);
    if (!key) {
      const cursor = params.cursor === undefined ? state.nextId : uint(params.cursor);
      return { market: marketAddress, collection: state.collection, usdt: token,
        ...await listPage(client, info, state, cursor, uint(params.limit ?? '10')) };
    }
    const row = await listing(client, info, state, uint(key));
    requireValue(row, 'Listing closed or missing', 404);
    return row;
  }
  return createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    if (origin && req.headers.origin === origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
      if (req.method === 'OPTIONS') return res.writeHead(204).end();
    }
    try {
      const data = await route(req, res);
      if (res.writableEnded) return;
      res.end(JSON.stringify(data, (_, value) => typeof value === 'bigint' ? value.toString() : value));
    } catch (err) {
      const known = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599;
      res.statusCode = known ? err.status : 502;
      res.end(JSON.stringify({ error: known ? err.message : 'Unable to read upstream or contract data' }));
    }
  });
}

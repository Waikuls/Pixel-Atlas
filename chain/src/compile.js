import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import solc from 'solc';

const resolve = createRequire(import.meta.url).resolve;
const contracts = new URL('../contracts/', import.meta.url);

export function compile(extraSources = {}) {
  const sources = { ...extraSources };
  for (const file of readdirSync(contracts, { recursive: true })) {
    if (!file.endsWith('.sol')) continue;
    const name = file.replaceAll('\\', '/');
    sources[name] = { content: readFileSync(new URL(name, contracts), 'utf8') };
  }
  const input = {
    language: 'Solidity',
    sources,
    settings: {
      evmVersion: 'istanbul',
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } }
    }
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), {
    import(name) {
      if (!name.startsWith('@openzeppelin/contracts/')) return { error: 'Unknown import' };
      return { contents: readFileSync(resolve(name), 'utf8') };
    }
  }));
  const errors = (output.errors ?? []).filter(e => e.severity === 'error');
  if (errors.length) throw new Error(errors.map(e => e.formattedMessage).join('\n'));
  const result = {};
  for (const file of Object.keys(sources)) {
    for (const [name, c] of Object.entries(output.contracts[file])) {
      result[name] = { abi: c.abi, bytecode: '0x' + c.evm.bytecode.object };
    }
  }
  return result;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const dir = new URL('../artifacts/', import.meta.url);
  const artifacts = compile();
  mkdirSync(dir, { recursive: true });
  for (const name of ['ItemMarket', 'GameItems', 'MockUSDT']) {
    writeFileSync(new URL(name + '.json', dir), JSON.stringify(artifacts[name], null, 2));
  }
  console.log('Compiled for Istanbul:', fileURLToPath(new URL('ItemMarket.json', dir)));
}

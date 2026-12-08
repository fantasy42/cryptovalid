import path from 'node:path';
import {readFile, readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

import type {Catalog} from '../../docs/catalog/types.ts';
import type {SupportedChain} from '../../src/any/types.ts';

import {describe, expect, it} from 'vite-plus/test';

import {ERROR_CODES} from '../../docs/catalog/error-codes.ts';
import {ENTRY_DOCS} from '../../docs/catalog/index.ts';
import {ROUTE_SUMMARIES, router} from '../../docs/catalog/router.ts';
import {ROUTES} from '../../src/any/routes.ts';
import {ValidationErrorCodes} from '../../src/constants.ts';
import {ENTRIES} from '../entries.ts';
import {validateCatalog} from './validate.ts';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

const EXCLUDED_ENTRIES = new Set(['index', 'any', 'constants']);

const EXPECTED_CHAINS: Record<SupportedChain, true> = {
  Bitcoin: true,
  Ethereum: true,
  BNB: true,
  Polygon: true,
  Solana: true,
  TRON: true,
  Litecoin: true,
  XRP: true,
  Stellar: true,
  TON: true,
};

const CATALOG: Catalog = {
  entries: ENTRY_DOCS,
  router,
  errorCodes: ERROR_CODES,
};

const ENTRY_SOURCES: Readonly<Record<string, string>> = ENTRIES;

const moduleCache = new Map<string, Record<string, unknown>>();

async function loadEntryModule(id: string): Promise<Record<string, unknown>> {
  const cached = moduleCache.get(id);

  if (cached) {
    return cached;
  }

  if (!Object.hasOwn(ENTRY_SOURCES, id)) {
    throw new Error(`Entry "${id}" is not registered in scripts/entries.ts.`);
  }

  const module = (await import(
    /* @vite-ignore */ `../../${ENTRY_SOURCES[id]}`
  )) as Record<string, unknown>;

  moduleCache.set(id, module);
  return module;
}

describe('catalog completeness', () => {
  it('accepts the complete catalog', () => {
    expect(validateCatalog(CATALOG)).toEqual([]);
  });

  it('documents every public chain and token alias exactly once', () => {
    const publicEntries = Object.keys(ENTRIES)
      .filter((id) => !EXCLUDED_ENTRIES.has(id))
      .sort();
    const catalogEntries = ENTRY_DOCS.map((entry) => entry.id).sort();

    expect(catalogEntries).toEqual(publicEntries);
  });

  it('covers every SupportedChain exactly once', () => {
    const chainLabels = ENTRY_DOCS.filter(
      (entry) => entry.kind === 'chain'
    ).map((entry) => entry.chain);

    expect(chainLabels.sort()).toEqual(Object.keys(EXPECTED_CHAINS).sort());
    expect(new Set(chainLabels).size).toBe(chainLabels.length);
  });

  it.each(ENTRY_DOCS)(
    'matches the module value exports for $id',
    async (entry) => {
      const module = await loadEntryModule(entry.id);
      const moduleExports = Object.keys(module).sort();
      const documentedExports = entry.exports
        .map((exportDoc) => exportDoc.name)
        .sort();

      expect(moduleExports).toEqual(documentedExports);
    }
  );

  it('documents every error code in declaration order', () => {
    expect(ERROR_CODES.map((entry) => entry.code)).toEqual(
      Object.keys(ValidationErrorCodes)
    );
  });

  it('keeps route summaries aligned with the live route table', () => {
    expect(ROUTE_SUMMARIES).toHaveLength(ROUTES.length);
    expect(ROUTE_SUMMARIES.every((summary) => summary.trim().length > 0)).toBe(
      true
    );
  });

  it('routes every SupportedChain through the router', () => {
    const configuredChains = ROUTES.flatMap((route) =>
      route.validators.map(({chain}) => chain)
    );

    expect(new Set(configuredChains)).toEqual(
      new Set(Object.keys(EXPECTED_CHAINS))
    );
  });

  it('does not couple shipped source to the documentation catalog', async () => {
    const sourceDir = path.join(rootDir, 'src');
    const files = (await readdir(sourceDir, {recursive: true})).filter((file) =>
      file.endsWith('.ts')
    );
    const offenders: string[] = [];

    for (const file of files) {
      const source = await readFile(path.join(sourceDir, file), 'utf8');

      if (source.includes('docs/catalog')) {
        offenders.push(file);
      }
    }

    expect(offenders).toEqual([]);
  });
});

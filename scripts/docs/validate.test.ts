import type {
  AliasDoc,
  CanonicalForm,
  Catalog,
  ChainDoc,
  EntryDoc,
  ErrorCodeDoc,
  ExportKind,
  FormatDoc,
  NetworkScope,
} from '../../docs/catalog/types.ts';
import type {ValidationErrorCode} from '../../src/constants.ts';
import type {SupportedChain} from '../../src/any/types.ts';

import {describe, expect, it} from 'vite-plus/test';

import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  OWNERSHIP_NOT_VERIFIED,
} from '../../docs/catalog/common.ts';
import {ValidationErrorCodes} from '../../src/constants.ts';
import {FIXTURE_CATALOG} from './fixtures.ts';
import {validateCatalog} from './validate.ts';

function cloneCatalog(): Catalog {
  return structuredClone(FIXTURE_CATALOG);
}

function getChain(catalog: Catalog, id: string): ChainDoc {
  const doc = catalog.entries.find((entry) => entry.id === id);

  if (!doc || doc.kind !== 'chain') {
    throw new Error(`Missing chain fixture "${id}".`);
  }

  return doc;
}

function getAlias(catalog: Catalog, id: string): AliasDoc {
  const doc = catalog.entries.find((entry) => entry.id === id);

  if (!doc || doc.kind !== 'token-alias') {
    throw new Error(`Missing token-alias fixture "${id}".`);
  }

  return doc;
}

function getFormat(doc: ChainDoc, id: string): FormatDoc<string> {
  const format = doc.formats.find((candidate) => candidate.id === id);

  if (!format) {
    throw new Error(`Missing format fixture "${id}".`);
  }

  return format;
}

describe('validateCatalog', () => {
  it('accepts the fixture catalog', () => {
    expect(validateCatalog(cloneCatalog())).toEqual([]);
  });

  it('rejects duplicate entry ids', () => {
    const catalog = cloneCatalog();
    catalog.entries[2].id = 'btc';

    expect(validateCatalog(catalog)).toContain('Entry "btc" id is duplicated.');
  });

  it('rejects non-kebab-case entry ids', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').id = 'Bitcoin_Mainnet';

    expect(validateCatalog(catalog)).toContain(
      'Entry "Bitcoin_Mainnet" id must be lowercase kebab-case.'
    );
  });

  it('rejects unknown and duplicated chain labels', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.chain = 'Dogecoin' as SupportedChain;

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" chain "Dogecoin" is not a SupportedChain value.'
    );

    bitcoin.chain = 'Bitcoin';
    getChain(catalog, 'eth').chain = 'Bitcoin';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" chain "Bitcoin" is documented more than once.'
    );
  });

  it('rejects duplicate format ids within an entry', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.formats[1].id = 'p2pkh';

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" format "p2pkh" id is duplicated.'
    );
  });

  it('rejects non-kebab-case format ids and empty labels', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'btc'), 'p2pkh');
    format.id = 'P2PKH_Format';
    format.label = '';
    const issues = validateCatalog(catalog);

    expect(issues).toContain(
      'Entry "btc" format "P2PKH_Format" id must be lowercase kebab-case.'
    );
    expect(issues).toContain(
      'Entry "btc" format "P2PKH_Format" label must be a non-empty string.'
    );
  });

  it('requires a valid and an invalid example per format', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'btc'), 'p2pkh');
    format.examples.valid = [];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" format "p2pkh" must include at least one valid example.'
    );

    format.examples.valid = ['1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'];
    format.examples.invalid = [];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" format "p2pkh" must include at least one invalid example.'
    );
  });

  it('requires at least one check phrase per format', () => {
    const catalog = cloneCatalog();
    getFormat(getChain(catalog, 'btc'), 'p2pkh').checks = [];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" format "p2pkh" checks must contain at least one phrase.'
    );
  });

  it('enforces the 240-character summary limit', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').summary = 'x'.repeat(241);

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" summary must be at most 240 characters.'
    );
  });

  it('requires a note for network-agnostic and mainnet-and-testnet scopes', () => {
    const catalog = cloneCatalog();
    getFormat(getChain(catalog, 'eth'), 'evm').network = {
      scope: 'network-agnostic',
    };

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" format "evm" network note is required for scope "network-agnostic".'
    );

    getFormat(getChain(catalog, 'eth'), 'evm').network = {
      scope: 'mainnet-and-testnet',
    };

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" format "evm" network note is required for scope "mainnet-and-testnet".'
    );
  });

  it('requires a checksum note for conditional checksums', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'eth'), 'evm');
    format.checksum = 'conditional';
    delete format.checksumNote;

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" format "evm" checksumNote is required when checksum is "conditional".'
    );
  });

  it('rejects a present-but-empty checksum note', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'eth'), 'evm');
    format.checksum = 'none';
    format.checksumNote = '';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" format "evm" checksumNote must be a non-empty string.'
    );
  });

  it('rejects a checksum note on a non-conditional checksum', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'eth'), 'evm');
    format.checksum = 'verified';
    format.checksumNote = 'EIP-55 was verified';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" format "evm" checksumNote is only allowed when checksum is "conditional".'
    );
  });

  it('rejects unknown network scopes and canonical forms', () => {
    const catalog = cloneCatalog();
    const format = getFormat(getChain(catalog, 'btc'), 'p2pkh');
    format.network = {scope: 'multi-chain' as NetworkScope};
    format.canonicalization = 'uppercase' as CanonicalForm;
    const issues = validateCatalog(catalog);

    expect(issues).toContain(
      'Entry "btc" format "p2pkh" network scope is not recognized.'
    );
    expect(issues).toContain(
      'Entry "btc" format "p2pkh" canonicalization is not recognized.'
    );
  });

  it('requires the shared not-verified statements', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.notVerified = bitcoin.notVerified.filter(
      (statement) => statement !== OWNERSHIP_NOT_VERIFIED
    );

    expect(validateCatalog(catalog)).toContain(
      `Entry "btc" notVerified must include the shared statement: "${OWNERSHIP_NOT_VERIFIED}"`
    );
  });

  it('requires the checksum statement when a checksum is verified', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.notVerified = bitcoin.notVerified.filter(
      (statement) => statement !== CHECKSUM_NOT_OWNERSHIP
    );

    expect(validateCatalog(catalog)).toContain(
      `Entry "btc" notVerified must include the shared statement: "${CHECKSUM_NOT_OWNERSHIP}"`
    );
  });

  it('requires an alias target that is a chain entry', () => {
    const catalog = cloneCatalog();
    getAlias(catalog, 'usdt-erc20').target = 'missing';

    expect(validateCatalog(catalog)).toContain(
      'Entry "usdt-erc20" target "missing" must reference a chain entry.'
    );
  });

  it('requires alias targets to define exactly one format', () => {
    const catalog = cloneCatalog();
    const ethereum = getChain(catalog, 'eth');
    ethereum.formats = [
      ...ethereum.formats,
      {
        ...ethereum.formats[0],
        id: 'evm-second',
        label: 'EVM hex second',
      },
    ];

    expect(validateCatalog(catalog)).toContain(
      'Entry "usdt-erc20" target "eth" must define exactly one format.'
    );
    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateERC20" is an alias, but aliases require a single-format target.'
    );
  });

  it('requires the alias not-verified statement', () => {
    const catalog = cloneCatalog();
    const alias = getAlias(catalog, 'usdt-erc20');
    alias.notVerified = alias.notVerified.filter(
      (statement) => statement !== ALIAS_NOT_VERIFIED
    );

    expect(validateCatalog(catalog)).toContain(
      `Entry "usdt-erc20" notVerified must include the shared statement: "${ALIAS_NOT_VERIFIED}"`
    );
  });

  it('rejects duplicate export names', () => {
    const catalog = cloneCatalog();
    const ethereum = getChain(catalog, 'eth');
    ethereum.exports[1].name = 'validateETH';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateETH" is duplicated.'
    );
  });

  it('requires a batch export', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.exports = bitcoin.exports.filter((doc) => doc.kind !== 'batch');

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" must include at least one "batch" export.'
    );
  });

  it('requires a validator export on a chain entry', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.exports = bitcoin.exports.filter((doc) => doc.kind === 'batch');

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" must include at least one "validator" export.'
    );
  });

  it('requires an alias export on a token-alias entry', () => {
    const catalog = cloneCatalog();
    const alias = getAlias(catalog, 'usdt-erc20');
    const [primary] = alias.exports;

    primary.kind = 'validator';
    delete primary.aliasOf;

    expect(validateCatalog(catalog)).toContain(
      'Entry "usdt-erc20" must include at least one "alias" export.'
    );
  });

  it('rejects missing export names and unknown export kinds', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.exports[0].name = '';
    bitcoin.exports[1].kind = 'function' as ExportKind;
    const issues = validateCatalog(catalog);

    expect(issues).toContain(
      'Entry "btc" export 1 must have a non-empty name.'
    );
    expect(issues).toContain(
      'Entry "btc" export "validateBTCBatch" kind must be "validator", "batch", or "alias".'
    );
  });

  it('rejects aliasOf on non-alias exports', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').exports[0].aliasOf = 'validateBTC';

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" export "validateBTC" aliasOf is only allowed on exports of kind "alias".'
    );
  });

  it('requires aliasOf on alias exports', () => {
    const catalog = cloneCatalog();
    delete getChain(catalog, 'eth').exports[2].aliasOf;

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateERC20" aliasOf is required for alias exports.'
    );
  });

  it('requires aliasOf to resolve in the entry or its target', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'eth').exports[2].aliasOf = 'validateNope';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateERC20" aliasOf "validateNope" does not resolve to an export in the entry or its target.'
    );
  });

  it('rejects aliasOf that targets a batch export', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'eth').exports[2].aliasOf = 'validateETHBatch';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateERC20" aliasOf "validateETHBatch" must reference a "validator" or "alias" export, not a batch export.'
    );
  });

  it('rejects aliasOf that targets a batch export in the target chain', () => {
    const catalog = cloneCatalog();
    getAlias(catalog, 'usdt-erc20').exports[0].aliasOf = 'validateETHBatch';

    expect(validateCatalog(catalog)).toContain(
      'Entry "usdt-erc20" export "validateUSDTERC20" aliasOf "validateETHBatch" must reference a "validator" or "alias" export, not a batch export.'
    );
  });

  it('rejects self-aliases', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'eth').exports[2].aliasOf = 'validateERC20';

    expect(validateCatalog(catalog)).toContain(
      'Entry "eth" export "validateERC20" aliasOf must not reference the export itself.'
    );
  });

  it('requires at least one HTTPS reference', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').references = [];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" references must include at least one reference.'
    );
  });

  it('rejects non-HTTPS and duplicate reference URLs', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.references = [
      {title: 'BIP173', url: 'http://github.com/bitcoin/bips'},
    ];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" references[0] URL must be an absolute HTTPS URL.'
    );

    bitcoin.references = [
      {title: 'BIP173', url: 'https://github.com/bitcoin/bips'},
      {title: 'BIP173 again', url: 'https://github.com/bitcoin/bips'},
    ];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" references[1] URL "https://github.com/bitcoin/bips" is duplicated.'
    );
  });

  it('rejects empty reference titles', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').references = [
      {title: ' ', url: 'https://example.com'},
    ];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" references[0] title must be a non-empty string.'
    );
  });

  it('requires router references', () => {
    const catalog = cloneCatalog();
    catalog.router.references = [];

    expect(validateCatalog(catalog)).toContain(
      'Router "any" references must include at least one reference.'
    );
  });

  it('validates router example chains', () => {
    const catalog = cloneCatalog();
    catalog.router.examples.valid[0].chains = ['Nope' as SupportedChain];

    expect(validateCatalog(catalog)).toContain(
      'Router "any" valid[0] chain "Nope" is not a SupportedChain value.'
    );

    catalog.router.examples.valid[0].chains = ['Ethereum', 'Ethereum'];

    expect(validateCatalog(catalog)).toContain(
      'Router "any" valid[0] chain "Ethereum" is duplicated.'
    );
  });

  it('validates router example codes', () => {
    const catalog = cloneCatalog();
    catalog.router.examples.invalid[0].code = 'BOGUS' as ValidationErrorCode;

    expect(validateCatalog(catalog)).toContain(
      'Router "any" invalid[0] code "BOGUS" is not a ValidationErrorCodes member.'
    );
  });

  it('rejects duplicate error codes', () => {
    const catalog = cloneCatalog();
    catalog.errorCodes[1].code = ValidationErrorCodes.EMPTY;

    expect(validateCatalog(catalog)).toContain(
      'Error code 2 "EMPTY" is duplicated.'
    );
  });

  it('rejects unknown error codes and empty descriptions', () => {
    const catalog = cloneCatalog();
    catalog.errorCodes[0].code = 'BOGUS' as ValidationErrorCode;
    catalog.errorCodes[1].description = '';

    expect(validateCatalog(catalog)).toContain(
      'Error code 1 "BOGUS" is not a ValidationErrorCodes member.'
    );
    expect(validateCatalog(catalog)).toContain(
      'Error code 2 description must be a non-empty string.'
    );
  });

  it('rejects an empty error-code list', () => {
    const catalog = cloneCatalog();
    catalog.errorCodes = [];

    expect(validateCatalog(catalog)).toContain(
      'Error codes must contain at least one description.'
    );
  });

  it('reports malformed entries, formats, and error codes without throwing', () => {
    const entriesCatalog = cloneCatalog();
    entriesCatalog.entries = [null as unknown as EntryDoc];
    entriesCatalog.errorCodes = [null as unknown as ErrorCodeDoc];

    expect(() => validateCatalog(entriesCatalog)).not.toThrow();
    expect(validateCatalog(entriesCatalog)).toContain(
      'Every catalog entry must be an object.'
    );
    expect(validateCatalog(entriesCatalog)).toContain(
      'Error code 1 must be an object.'
    );

    const formatsCatalog = cloneCatalog();
    getChain(formatsCatalog, 'btc').formats = [
      null as unknown as FormatDoc<string>,
    ];

    expect(() => validateCatalog(formatsCatalog)).not.toThrow();
    expect(validateCatalog(formatsCatalog)).toContain(
      'Entry "btc" format 1 must be an object.'
    );
  });

  it('reports non-array catalog sections without throwing', () => {
    const catalog = cloneCatalog();
    catalog.entries = null as unknown as EntryDoc[];
    catalog.errorCodes = null as unknown as ErrorCodeDoc[];
    catalog.router = null as unknown as Catalog['router'];

    expect(() => validateCatalog(catalog)).not.toThrow();

    const issues = validateCatalog(catalog);

    expect(issues).toContain('Catalog entries must be an array.');
    expect(issues).toContain('Catalog router documentation is required.');
    expect(issues).toContain('Catalog error codes must be an array.');
  });

  it('rejects an unsupported entry kind', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');

    catalog.entries = [
      {...bitcoin, kind: 'router'} as unknown as EntryDoc,
      ...catalog.entries.slice(1),
    ];

    expect(validateCatalog(catalog)).toContain(
      'Entry "btc" has an unsupported kind.'
    );
  });
});

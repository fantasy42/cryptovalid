import type {Catalog, ChainDoc} from '../../docs/catalog/types.ts';

import {describe, expect, it} from 'vite-plus/test';

import {ROUTE_SUMMARIES} from '../../docs/catalog/router.ts';
import {ROUTES} from '../../src/any/routes.ts';
import {FIXTURE_CATALOG} from './fixtures.ts';
import {
  GENERATED_MARKER,
  README_BLOCK_MARKERS,
  renderAliasPage,
  renderChainPage,
  renderEntryPage,
  renderErrorCodesPage,
  renderIndexPage,
  renderReadmeBlocks,
  renderRouterPage,
  replaceReadmeBlock,
} from './render.ts';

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

function headings(markdown: string, level: 2 | 3): string[] {
  const prefix = `${'#'.repeat(level)} `;

  return markdown
    .split('\n')
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length));
}

function pageBody(markdown: string): string {
  return markdown.replace(GENERATED_MARKER, '');
}

describe('renderChainPage', () => {
  it('renders the documented chain page structure', () => {
    const catalog = cloneCatalog();
    const page = renderChainPage(catalog, getChain(catalog, 'btc'));

    expect(page.startsWith(GENERATED_MARKER)).toBe(true);
    expect(page.endsWith('\n')).toBe(true);
    expect(page).not.toContain('\r');
    expect(page).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(headings(page, 2)).toEqual([
      'At a glance',
      'Formats',
      'What is not verified',
      'Limitations',
      'API',
      'Related',
      'References',
    ]);
    expect(headings(page, 3)).toEqual(['P2PKH', 'Bech32 v0']);
    expect(page).toContain('| Formats | P2PKH, Bech32 v0 |');
    expect(page).toContain('- Checksum: verified');
    expect(page).toContain('- Network: Mainnet only');
    expect(page).toContain('- Canonical form: lowercase');
    expect(page).toContain(
      '- Valid: `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa` -> `P2PKH`'
    );
    expect(page).toContain(
      '- Invalid: `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb` -> `INVALID_CHECKSUM`'
    );
    expect(page).toContain('| Result | `ValidationResult<P2PKH \\| Bech32>` |');
  });

  it('renders an empty limitations section with the fallback', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.limitations = [];

    expect(renderChainPage(catalog, bitcoin)).toContain(
      'No additional limitations are documented.'
    );
  });

  it('renders the conditional checksum note', () => {
    const catalog = cloneCatalog();
    const page = renderChainPage(catalog, getChain(catalog, 'eth'));

    expect(page).toContain(
      '- Checksum: conditional. EIP-55 is verified only when the address mixes upper and lower case.'
    );
  });

  it('renders an unknown related id as code without a link', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.related = ['missing'];

    const page = renderChainPage(catalog, bitcoin);

    expect(page).toContain('- `missing`');
    expect(page).not.toContain('[missing]');
  });
});

describe('renderAliasPage', () => {
  it('composes the target formats and merges references', () => {
    const catalog = cloneCatalog();
    const alias = catalog.entries.find((entry) => entry.id === 'usdt-erc20');

    if (!alias || alias.kind !== 'token-alias') {
      throw new Error('Missing token-alias fixture.');
    }

    const page = renderAliasPage(catalog, alias);

    expect(headings(page, 2)).toEqual([
      'At a glance',
      'Alias',
      'Formats',
      'What is not verified',
      'Limitations',
      'API',
      'Related',
      'References',
    ]);
    expect(headings(page, 3)).toEqual(['EVM hex']);
    expect(page).toContain(
      'This entry validates the same address format and checksum rules as [Ethereum](eth.md).'
    );
    expect(page).toContain('[Tether](https://tether.to/)');
    expect(page).toContain('[EIP-55](https://eips.ethereum.org/EIPS/eip-55)');
    expect(page.indexOf('https://tether.to/')).toBeLessThan(
      page.indexOf('https://eips.ethereum.org/EIPS/eip-55')
    );
  });

  it('removes duplicate reference URLs when merging', () => {
    const catalog = cloneCatalog();
    const alias = catalog.entries.find((entry) => entry.id === 'usdt-erc20');

    if (!alias || alias.kind !== 'token-alias') {
      throw new Error('Missing token-alias fixture.');
    }

    alias.references = [
      {title: 'EIP-55', url: 'https://eips.ethereum.org/EIPS/eip-55'},
    ];

    const page = renderAliasPage(catalog, alias);
    const url = 'https://eips.ethereum.org/EIPS/eip-55';

    expect(page.split(url)).toHaveLength(2);
  });
});

describe('renderRouterPage', () => {
  it('renders routes from the live table in order', () => {
    const page = renderRouterPage(
      FIXTURE_CATALOG.router,
      ROUTES,
      ROUTE_SUMMARIES
    );

    expect(headings(page, 2)).toEqual([
      'At a glance',
      'Routes',
      'Semantics',
      'Examples',
      'What is not verified',
      'Limitations',
      'API',
      'Related',
      'References',
    ]);
    expect(headings(page, 3)).toEqual(['Valid examples', 'Invalid examples']);

    // Pin every row so a summary swap or a mid-table insertion is a failure,
    // not just a length mismatch. Rows pair `ROUTE_SUMMARIES[index]` with
    // `ROUTES[index]`, so asserting the rendered pairing by index is the only
    // check that catches a summary drifting to the wrong route.
    const expectedRows = [
      '| 1 | EVM hex shape | Ethereum, BNB, Polygon |',
      '| 2 | Bitcoin Base58 or Bech32 prefix | Bitcoin |',
      '| 3 | Litecoin Base58 or Bech32 prefix | Litecoin |',
      '| 4 | TRON T-address | TRON |',
      '| 5 | XRP Classic or X-Address | XRP |',
      '| 6 | Stellar G/M account | Stellar |',
      '| 7 | TON raw or user-friendly | TON |',
      '| 8 | Solana Base58 shape | Solana |',
    ];

    for (const row of expectedRows) {
      expect(page).toContain(row);
    }
    expect(page).toContain(
      '- `0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045` -> `Ethereum`, `BNB`, `Polygon`'
    );
  });

  it('rejects a route summary mismatch', () => {
    expect(() => renderRouterPage(FIXTURE_CATALOG.router, ROUTES, [])).toThrow(
      /Route summary count 0 does not match route count 8/
    );
  });
});

describe('renderErrorCodesPage', () => {
  it('renders the documented error-code structure', () => {
    const page = renderErrorCodesPage(FIXTURE_CATALOG.errorCodes);

    expect(headings(page, 2)).toEqual([
      'At a glance',
      'Codes',
      'API',
      'References',
    ]);
    expect(headings(page, 3)).toEqual([]);
    expect(page).toContain('| Codes | 3 |');
    expect(page).toContain(
      '| `EMPTY` | Address was empty or only whitespace. |'
    );
    expect(page).toContain(
      '| `ValidationErrorCodes` | constant | Stable mapping from code names to code strings. |'
    );
  });
});

describe('renderIndexPage', () => {
  it('renders deterministic index links', () => {
    const catalog = cloneCatalog();
    const page = renderIndexPage(catalog);

    expect(headings(page, 2)).toEqual([
      'Chains',
      'Token aliases',
      'Router',
      'Error codes',
      'Policies',
    ]);
    expect(headings(page, 3)).toEqual([]);
    expect(page).toContain('[Bitcoin](btc.md)');
    expect(page).toContain('[Ethereum](eth.md)');
    expect(page).toContain('[USDT on Ethereum](usdt-erc20.md)');
    expect(page).toContain('[Universal validation](any.md)');
    expect(page).toContain('[Error codes](constants.md)');
    expect(page).toContain('[Security model](../security-model.md)');
    expect(page).toContain('[Versioning](../versioning.md)');
    expect(page).toContain('[Authoring guide](../authoring.md)');
    expect(renderIndexPage(catalog)).toBe(page);
  });
});

describe('renderEntryPage', () => {
  it('dispatches chain and token-alias entries', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    const alias = catalog.entries.find((entry) => entry.id === 'usdt-erc20');

    if (!alias || alias.kind !== 'token-alias') {
      throw new Error('Missing token-alias fixture.');
    }

    expect(renderEntryPage(catalog, bitcoin)).toBe(
      renderChainPage(catalog, bitcoin)
    );
    expect(renderEntryPage(catalog, alias)).toBe(
      renderAliasPage(catalog, alias)
    );
  });
});

describe('renderReadmeBlocks', () => {
  it('renders generated chains, aliases, and error tables', () => {
    const blocks = renderReadmeBlocks(cloneCatalog());

    expect(blocks.chains).toContain(
      '| Chain | Validators | Formats | Network | Checksum |'
    );
    expect(blocks.chains).toContain(
      '| [Bitcoin](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/btc.md) | `validateBTC` | P2PKH, Bech32 v0 | Mainnet only | Verified |'
    );
    expect(blocks.chains).toContain(
      '| [Ethereum](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/eth.md) | `validateETH`, `validateERC20` | EVM hex | Network-agnostic | Conditional |'
    );
    expect(blocks.aliases).toContain('| Alias | Base chain | Success `type` |');
    expect(blocks.aliases).toContain(
      '| `validateERC20`, `validateUSDTERC20` | Ethereum | `Ethereum` |'
    );
    expect(blocks.errors).toContain('| Code | Meaning |');
    expect(blocks.errors).toContain(
      '| `EMPTY` | Address was empty or only whitespace. |'
    );
  });

  it('escapes pipes in table cells', () => {
    const catalog = cloneCatalog();
    getChain(catalog, 'btc').title = 'Bitcoin | Mainnet';

    const blocks = renderReadmeBlocks(catalog);

    expect(blocks.chains).toContain('[Bitcoin \\| Mainnet](');
    expect(renderIndexPage(catalog)).toContain('[Bitcoin \\| Mainnet](btc.md)');
  });

  it('renders Varies by format for mixed format summaries', () => {
    const catalog = cloneCatalog();
    const bitcoin = getChain(catalog, 'btc');
    bitcoin.formats[1].network = {scope: 'testnet-only'};
    bitcoin.formats[1].checksum = 'none';

    expect(renderReadmeBlocks(catalog).chains).toContain(
      '| P2PKH, Bech32 v0 | Varies by format | Varies by format |'
    );
  });
});

describe('replaceReadmeBlock', () => {
  const {start, end} = README_BLOCK_MARKERS.chains;

  function readmeWithBlock(): string {
    return [
      '# README',
      '',
      'Unrelated prose.',
      '',
      start,
      'old table',
      end,
      '',
      'More prose.',
    ].join('\n');
  }

  it('replaces only the text between the markers', () => {
    const next = replaceReadmeBlock(readmeWithBlock(), 'chains', 'new table');

    expect(next).toBe(
      [
        '# README',
        '',
        'Unrelated prose.',
        '',
        start,
        'new table',
        end,
        '',
        'More prose.',
      ].join('\n')
    );
  });

  it('rejects missing and duplicated markers', () => {
    expect(() =>
      replaceReadmeBlock(readmeWithBlock().replace(start, ''), 'chains', 'x')
    ).toThrow(/exactly one/);

    expect(() =>
      replaceReadmeBlock(
        readmeWithBlock().replace(start, `${start}\n${start}`),
        'chains',
        'x'
      )
    ).toThrow(/exactly one/);

    expect(() =>
      replaceReadmeBlock(readmeWithBlock().replace(end, ''), 'chains', 'x')
    ).toThrow(/exactly one/);
  });

  it('rejects a reversed marker pair', () => {
    const readme = [start, 'content', end].join('\n');
    const reversed = [end, 'content', start].join('\n');

    expect(() => replaceReadmeBlock(readme, 'chains', 'x')).not.toThrow();
    expect(() => replaceReadmeBlock(reversed, 'chains', 'x')).toThrow(
      /must come after/
    );
  });

  it('rejects CRLF README contents', () => {
    expect(() =>
      replaceReadmeBlock(
        readmeWithBlock().replace(/\n/g, '\r\n'),
        'chains',
        'x'
      )
    ).toThrow(/LF line endings/);
  });

  it('rejects CRLF generated content', () => {
    expect(() =>
      replaceReadmeBlock(readmeWithBlock(), 'chains', 'a\r\nb')
    ).toThrow(/LF line endings/);
  });

  it('rejects markers inside generated content', () => {
    expect(() =>
      replaceReadmeBlock(readmeWithBlock(), 'chains', `before\n${start}`)
    ).toThrow(/must not contain README markers/);
  });

  it('rejects nested documentation blocks', () => {
    const aliases = README_BLOCK_MARKERS.aliases;
    const nested = [start, aliases.start, 'nested', aliases.end, end].join(
      '\n'
    );

    expect(() => replaceReadmeBlock(nested, 'chains', 'x')).toThrow(
      /must not be nested/
    );
  });
});

describe('generated pages', () => {
  it('never contain CRLF or a timestamp', () => {
    const catalog = cloneCatalog();
    const pages = [
      ...catalog.entries.map((entry) => renderEntryPage(catalog, entry)),
      renderRouterPage(catalog.router, ROUTES, ROUTE_SUMMARIES),
      renderErrorCodesPage(catalog.errorCodes),
      renderIndexPage(catalog),
    ];

    for (const page of pages) {
      expect(page).not.toContain('\r');
      expect(page).not.toMatch(/\d{4}-\d{2}-\d{2}/);
      expect(pageBody(page).trimStart().startsWith('# ')).toBe(true);
    }
  });
});

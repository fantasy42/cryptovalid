import type {Catalog, ChainDoc} from '../../docs/catalog/types.ts';
import type {ReadmeBlock} from './render.ts';

import {afterEach, describe, expect, it} from 'vite-plus/test';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {GENERATED_MARKER, README_BLOCK_MARKERS} from './render.ts';
import {FIXTURE_CATALOG} from './fixtures.ts';
import {generateDocs} from './generate.ts';

const createdRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    createdRoots.map((rootDir) => rm(rootDir, {recursive: true, force: true}))
  );
  createdRoots.length = 0;
});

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

function fixtureReadme(): string {
  const blocks = Object.keys(README_BLOCK_MARKERS) as ReadmeBlock[];
  const lines = ['# Fixture README', '', 'Intro prose.', ''];

  for (const [index, block] of blocks.entries()) {
    const {start, end} = README_BLOCK_MARKERS[block];
    lines.push(start, `stale ${block} block`, end);

    const next = blocks[index + 1];

    if (next !== undefined) {
      lines.push('', `Prose between ${block} and ${next}.`, '');
    }
  }

  lines.push('', 'Outro prose.', '');

  return lines.join('\n');
}

async function createRoot(readme = fixtureReadme()): Promise<string> {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), 'cryptovalid-docs-'));

  createdRoots.push(rootDir);
  await writeFile(path.join(rootDir, 'README.md'), readme);

  return rootDir;
}

async function createGeneratedFixture(): Promise<string> {
  const rootDir = await createRoot();

  await generateDocs({rootDir, catalog: cloneCatalog()});

  return rootDir;
}

async function readReferenceSnapshot(
  rootDir: string
): Promise<Record<string, string>> {
  const referenceDir = path.join(rootDir, 'docs', 'reference');
  const names = (await readdir(referenceDir)).sort();
  const snapshot: Record<string, string> = {};

  for (const name of names) {
    snapshot[name] = await readFile(path.join(referenceDir, name), 'utf8');
  }

  return snapshot;
}

async function rejectionMessage(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }

  throw new Error('Expected generateDocs to reject.');
}

describe('generateDocs', () => {
  it('writes the reference pages and README blocks, then checks clean', async () => {
    const rootDir = await createRoot();
    const catalog = cloneCatalog();
    const result = await generateDocs({rootDir, catalog});

    expect(result.changed).toBe(true);
    expect(result.changedFiles).toEqual(
      expect.arrayContaining([
        'docs/reference/btc.md',
        'docs/reference/eth.md',
        'docs/reference/usdt-erc20.md',
        'docs/reference/any.md',
        'docs/reference/constants.md',
        'docs/reference/index.md',
        'README.md',
      ])
    );
    expect(result.changedFiles).toHaveLength(7);

    expect(Object.keys(await readReferenceSnapshot(rootDir))).toEqual([
      'any.md',
      'btc.md',
      'constants.md',
      'eth.md',
      'index.md',
      'usdt-erc20.md',
    ]);

    const readme = await readFile(path.join(rootDir, 'README.md'), 'utf8');

    expect(readme).toContain('| Chain | Validators | Formats | Network |');
    expect(readme).toContain('[Bitcoin](');
    expect(readme).toContain('| `validateERC20`, `validateUSDTERC20` |');
    expect(readme).toContain(
      '| `EMPTY` | Address was empty or only whitespace. |'
    );
    expect(readme).toContain('Intro prose.');
    expect(readme).toContain('Outro prose.');
    expect(readme).toContain('Prose between chains and aliases.');
    expect(readme).toContain('Prose between aliases and errors.');
    expect(readme).not.toContain('stale chains block');
    expect(readme.startsWith('# Fixture README\n\nIntro prose.\n\n')).toBe(
      true
    );
    expect(readme.endsWith('\n\nOutro prose.\n')).toBe(true);
    expect(readme).toContain(`${README_BLOCK_MARKERS.chains.start}\n| Chain`);

    await expect(
      generateDocs({rootDir, check: true, catalog: cloneCatalog()})
    ).resolves.toEqual({changed: false, changedFiles: []});
  });

  it('reports drift in check mode without writing', async () => {
    const rootDir = await createGeneratedFixture();
    const before = await readReferenceSnapshot(rootDir);
    const readmeBefore = await readFile(
      path.join(rootDir, 'README.md'),
      'utf8'
    );
    const changed = cloneCatalog();

    getChain(changed, 'btc').title = 'Bitcoin Test';

    const message = await rejectionMessage(
      generateDocs({rootDir, check: true, catalog: changed})
    );

    expect(message).toMatch(
      /docs\/reference\/btc\.md is missing or out of date/
    );
    expect(message).toMatch(
      /docs\/reference\/index\.md is missing or out of date/
    );
    expect(message).toMatch(/README\.md generated blocks are out of date/);

    expect(await readReferenceSnapshot(rootDir)).toEqual(before);
    expect(await readFile(path.join(rootDir, 'README.md'), 'utf8')).toBe(
      readmeBefore
    );
  });

  it('removes stale generated files in write mode and reports them in check mode', async () => {
    const rootDir = await createGeneratedFixture();
    const orphanPath = path.join(rootDir, 'docs', 'reference', 'orphan.md');

    await writeFile(orphanPath, `${GENERATED_MARKER}\n\n# Orphan page\n`);

    await expect(
      generateDocs({rootDir, check: true, catalog: cloneCatalog()})
    ).rejects.toThrow(/docs\/reference\/orphan\.md is stale/);

    await expect(readFile(orphanPath, 'utf8')).resolves.toContain(
      'Orphan page'
    );

    const result = await generateDocs({rootDir, catalog: cloneCatalog()});

    expect(result.changed).toBe(true);
    expect(result.changedFiles).toEqual(['docs/reference/orphan.md']);
    await expect(readFile(orphanPath, 'utf8')).rejects.toThrow();

    await expect(
      generateDocs({rootDir, check: true, catalog: cloneCatalog()})
    ).resolves.toEqual({changed: false, changedFiles: []});
  });

  it('fails on hand-written files in docs/reference without deleting or overwriting them', async () => {
    const rootDir = await createGeneratedFixture();
    const notesPath = path.join(rootDir, 'docs', 'reference', 'notes.md');
    const pagePath = path.join(rootDir, 'docs', 'reference', 'btc.md');

    await writeFile(notesPath, '# Notes\n');
    await writeFile(pagePath, '# Hand-written Bitcoin\n');

    await expect(
      generateDocs({rootDir, catalog: cloneCatalog()})
    ).rejects.toThrow(/docs\/reference\/notes\.md is not generated/);
    await expect(
      generateDocs({rootDir, check: true, catalog: cloneCatalog()})
    ).rejects.toThrow(/docs\/reference\/btc\.md is not generated/);
    await expect(readFile(notesPath, 'utf8')).resolves.toBe('# Notes\n');
    await expect(readFile(pagePath, 'utf8')).resolves.toBe(
      '# Hand-written Bitcoin\n'
    );
  });

  it('fails before writing when the catalog is invalid', async () => {
    const rootDir = await createRoot();
    const before = await readFile(path.join(rootDir, 'README.md'), 'utf8');
    const catalog = cloneCatalog();

    getChain(catalog, 'btc').title = '';

    await expect(generateDocs({rootDir, catalog})).rejects.toThrow(
      /The documentation catalog is invalid\./
    );
    await expect(generateDocs({rootDir, catalog})).rejects.toThrow(
      /Entry "btc" title must be a non-empty string\./
    );

    await expect(
      readFile(path.join(rootDir, 'README.md'), 'utf8')
    ).resolves.toBe(before);
    await expect(readdir(rootDir)).resolves.toEqual(['README.md']);
  });

  it('fails when a README block marker is missing', async () => {
    const missing = fixtureReadme().replace('<!-- docs:errors:start -->', '');
    const rootDir = await createRoot(missing);

    await expect(
      generateDocs({rootDir, catalog: cloneCatalog()})
    ).rejects.toThrow('exactly one "<!-- docs:errors:start -->"');
  });

  it('fails when a README block marker is duplicated', async () => {
    const {start} = README_BLOCK_MARKERS.chains;
    const duplicated = fixtureReadme().replace(start, `${start}\n${start}`);
    const rootDir = await createRoot(duplicated);

    await expect(
      generateDocs({rootDir, catalog: cloneCatalog()})
    ).rejects.toThrow('exactly one "<!-- docs:chains:start -->"');
  });

  it('fails when README uses CRLF line endings', async () => {
    const rootDir = await createRoot(fixtureReadme().replace(/\n/g, '\r\n'));

    await expect(
      generateDocs({rootDir, catalog: cloneCatalog()})
    ).rejects.toThrow(/README\.md must use LF line endings/);
  });

  it('produces byte-identical output on repeated runs', async () => {
    const rootDir = await createRoot();

    await generateDocs({rootDir, catalog: cloneCatalog()});
    const firstPages = await readReferenceSnapshot(rootDir);
    const firstReadme = await readFile(path.join(rootDir, 'README.md'), 'utf8');

    const second = await generateDocs({rootDir, catalog: cloneCatalog()});

    expect(second).toEqual({changed: false, changedFiles: []});
    expect(await readReferenceSnapshot(rootDir)).toEqual(firstPages);
    expect(await readFile(path.join(rootDir, 'README.md'), 'utf8')).toBe(
      firstReadme
    );
  });
});

describe('repository documentation', () => {
  it('is generated and current', async () => {
    await expect(generateDocs({check: true})).resolves.toEqual({
      changed: false,
      changedFiles: [],
    });
  });
});

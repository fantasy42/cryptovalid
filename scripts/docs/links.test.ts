import type {EntryDoc} from '../../docs/catalog/types.ts';

import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

import {describe, expect, it} from 'vite-plus/test';

import {ENTRY_DOCS} from '../../docs/catalog/index.ts';
import {ENTRIES} from '../entries.ts';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

const REFERENCE_BASE_URL =
  'https://github.com/fantasy42/cryptovalid/blob/master/docs/reference';

const ENTRY_SOURCES: Readonly<Record<string, string>> = ENTRIES;

async function readSource(relativePath: string): Promise<string> {
  return readFile(path.join(rootDir, relativePath), 'utf8');
}

function referenceLink(id: string): string {
  return `@see ${REFERENCE_BASE_URL}/${id}.md`;
}

describe('public JSDoc reference links', () => {
  it.each(ENTRY_DOCS)(
    'links $id to its generated reference page',
    async (entry: EntryDoc) => {
      const sourcePath = ENTRY_SOURCES[entry.id];

      expect(sourcePath).toBeDefined();

      const source = await readSource(sourcePath);

      expect(source).toContain(referenceLink(entry.id));
    }
  );

  it('links the router entry to its generated reference page', async () => {
    const source = await readSource('src/any/index.ts');

    expect(source).toContain(referenceLink('any'));
  });

  it('links the error-code entry to its generated reference page', async () => {
    const source = await readSource('src/constants.ts');

    expect(source).toContain(referenceLink('constants'));
  });
});

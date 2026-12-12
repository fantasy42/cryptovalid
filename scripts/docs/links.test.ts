import type {EntryDoc, ExportDoc} from '../../docs/catalog/types.ts';

import path from 'node:path';
import {access, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

import {glob} from 'tinyglobby';
import {describe, expect, it} from 'vite-plus/test';

import {ENTRY_DOCS} from '../../docs/catalog/index.ts';
import {router} from '../../docs/catalog/router.ts';
import {ENTRIES} from '../entries.ts';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..'
);

const REFERENCE_BASE_URL =
  'https://github.com/fantasy42/cryptovalid/blob/master/docs/reference';
const REPO_BLOB_PREFIX =
  'https://github.com/fantasy42/cryptovalid/blob/master/';

const ENTRY_SOURCES: Readonly<Record<string, string>> = ENTRIES;

const MARKDOWN_LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

async function readSource(relativePath: string): Promise<string> {
  return readFile(path.join(rootDir, relativePath), 'utf8');
}

function referenceLink(id: string): string {
  return `@see ${REFERENCE_BASE_URL}/${id}.md`;
}

/**
 * Returns the JSDoc block immediately preceding an exported declaration.
 *
 * The tempered pattern stops at the first closing marker, so an earlier JSDoc
 * block cannot stand in for one that is missing on the export itself.
 */
function declarationJSDoc(
  source: string,
  exportName: string
): string | undefined {
  const name = exportName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    String.raw`\/\*\*(?:(?!\*\/)[\s\S])*?\*\/\s*export\s+(?:const|function)\s+${name}\b`
  );

  return pattern.exec(source)?.[0];
}

function expectDocumentedExports(
  entryId: string,
  exports: readonly ExportDoc[],
  source: string
): void {
  for (const exportDoc of exports) {
    const jsdoc = declarationJSDoc(source, exportDoc.name);
    const label = `Entry "${entryId}" export "${exportDoc.name}"`;

    expect(jsdoc, `${label} must have a JSDoc block.`).toBeDefined();

    if (exportDoc.kind === 'batch') {
      expect(
        jsdoc ?? '',
        `${label} must document that it throws TypeError.`
      ).toContain('@throws {TypeError}');
    } else {
      expect(
        jsdoc ?? '',
        `${label} must link its generated reference page.`
      ).toContain(referenceLink(entryId));
    }
  }
}

describe('public JSDoc', () => {
  it.each(ENTRY_DOCS)(
    'documents every export of $id',
    async (entry: EntryDoc) => {
      const sourcePath = ENTRY_SOURCES[entry.id];

      if (sourcePath === undefined) {
        throw new Error(
          `Entry "${entry.id}" is not registered in scripts/entries.ts.`
        );
      }

      expectDocumentedExports(
        entry.id,
        entry.exports,
        await readSource(sourcePath)
      );
    }
  );

  it('documents every router export', async () => {
    expectDocumentedExports(
      'any',
      router.exports,
      await readSource('src/any/index.ts')
    );
  });

  it('links the error-code entry to its reference page', async () => {
    const source = await readSource('src/constants.ts');
    const jsdoc = declarationJSDoc(source, 'ValidationErrorCodes');

    expect(
      jsdoc,
      'ValidationErrorCodes must have a JSDoc block.'
    ).toBeDefined();
    expect(jsdoc ?? '').toContain(referenceLink('constants'));
  });
});

function toPosix(value: string): string {
  return value.split(path.sep).join('/');
}

function markdownLinkTargets(markdown: string): string[] {
  const withoutCode = markdown
    .replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');

  return [...withoutCode.matchAll(MARKDOWN_LINK)].map((match) => match[1]);
}

/**
 * Resolves a Markdown link to a repository-relative path, or `undefined` when
 * it points outside the repository or at an in-page anchor.
 */
function resolveLink(sourceFile: string, target: string): string | undefined {
  if (target.startsWith('#') || target.startsWith('//')) {
    return undefined;
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
    if (!target.startsWith(REPO_BLOB_PREFIX)) {
      return undefined;
    }

    const pathPart = target
      .slice(REPO_BLOB_PREFIX.length)
      .split('#')[0]
      .split('?')[0];

    return pathPart.length > 0 ? path.posix.normalize(pathPart) : undefined;
  }

  const pathPart = target.split('#')[0].split('?')[0];

  if (pathPart.length === 0) {
    return undefined;
  }

  if (pathPart.startsWith('/')) {
    return path.posix.normalize(pathPart.slice(1));
  }

  return path.posix.normalize(
    path.posix.join(path.posix.dirname(toPosix(sourceFile)), pathPart)
  );
}

describe('documentation links', () => {
  it('resolves relative and repository links in Markdown', async () => {
    const files = (
      await glob(['README.md', 'AGENTS.md', '.github/*.md', 'docs/**/*.md'], {
        cwd: rootDir,
        dot: true,
        onlyFiles: true,
      })
    ).map(toPosix);
    const issues: string[] = [];

    expect(files).toEqual(
      expect.arrayContaining([
        'README.md',
        'AGENTS.md',
        '.github/CONTRIBUTING.md',
        'docs/security-model.md',
        'docs/authoring.md',
        'docs/reference/index.md',
      ])
    );

    for (const file of files.sort()) {
      for (const target of markdownLinkTargets(await readSource(file))) {
        const resolved = resolveLink(file, target);

        if (resolved === undefined) {
          continue;
        }

        try {
          await access(path.join(rootDir, resolved));
        } catch {
          issues.push(`${toPosix(file)} -> ${target}`);
        }
      }
    }

    expect(issues).toEqual([]);
  });
});

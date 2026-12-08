import type {Catalog} from '../../docs/catalog/types.ts';
import type {ReadmeBlock} from './render.ts';

import {randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {ERROR_CODES} from '../../docs/catalog/error-codes.ts';
import {ENTRY_DOCS} from '../../docs/catalog/index.ts';
import {ROUTE_SUMMARIES, router} from '../../docs/catalog/router.ts';
import {ROUTES} from '../../src/any/routes.ts';
import {isMainModule} from '../isMain.ts';
import {
  GENERATED_MARKER,
  README_BLOCK_MARKERS,
  renderEntryPage,
  renderErrorCodesPage,
  renderIndexPage,
  renderReadmeBlocks,
  renderRouterPage,
  replaceReadmeBlock,
} from './render.ts';
import {validateCatalog} from './validate.ts';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT_DIR = path.resolve(SCRIPT_DIR, '../..');
const REFERENCE_DIR = 'docs/reference';

const DEFAULT_CATALOG: Catalog = {
  entries: ENTRY_DOCS,
  router,
  errorCodes: ERROR_CODES,
};

export interface GenerateDocsOptions {
  /** Repository root containing `README.md` and `docs/`. */
  rootDir?: string;
  /** Compare without writing and throw when generated files are stale. */
  check?: boolean;
  /** Catalog to render; defaults to the full repository catalog. */
  catalog?: Catalog;
}

export interface GenerateDocsResult {
  /** `true` when at least one generated file or README block changed. */
  changed: boolean;
  /** Repository-relative paths written, removed, or stale. */
  changedFiles: readonly string[];
}

/**
 * Generates the reference pages and README tables from the documentation
 * catalog.
 *
 * The catalog is validated and every file is rendered in memory before any
 * write, so an invalid catalog or a malformed README leaves the repository
 * untouched. Writes are atomic and only files carrying the generated marker
 * are removed as stale; any other file in the reference directory is a hard
 * error, so hand-written documentation is never overwritten or deleted.
 *
 * @param options - Repository root, check mode, and optional catalog override.
 * @returns Whether anything changed and the paths that differ from disk.
 */
export async function generateDocs(
  options: GenerateDocsOptions = {}
): Promise<GenerateDocsResult> {
  const {
    rootDir = DEFAULT_ROOT_DIR,
    check = false,
    catalog = DEFAULT_CATALOG,
  } = options;

  const catalogIssues = validateCatalog(catalog);

  if (catalogIssues.length > 0) {
    throw new Error(
      formatIssues('The documentation catalog is invalid.', catalogIssues)
    );
  }

  const readmePath = path.join(rootDir, 'README.md');
  const referenceDir = path.join(rootDir, REFERENCE_DIR);
  const expectedFiles = renderReferenceFiles(catalog);
  const currentReadme = await fs.readFile(readmePath, 'utf8');
  const nextReadme = renderReadme(currentReadme, catalog);
  const currentFiles = await readReferenceFiles(referenceDir);

  assertNoHandWrittenFiles(currentFiles);

  const outdated = [...expectedFiles].filter(
    ([name, content]) => currentFiles.get(name) !== content
  );
  const stale = [...currentFiles.keys()].filter(
    (name) => !expectedFiles.has(name)
  );
  const readmeChanged = nextReadme !== currentReadme;
  const changedFiles = [
    ...outdated.map(([name]) => referenceFilePath(name)),
    ...stale.map(referenceFilePath),
    ...(readmeChanged ? ['README.md'] : []),
  ];

  if (check) {
    if (changedFiles.length > 0) {
      throw new Error(
        formatIssues(
          'Generated documentation is out of date. Run `vp run docs:gen`.',
          [
            ...outdated.map(
              ([name]) =>
                `${referenceFilePath(name)} is missing or out of date.`
            ),
            ...stale.map(
              (name) =>
                `${referenceFilePath(name)} is stale and must be removed.`
            ),
            ...(readmeChanged
              ? ['README.md generated blocks are out of date.']
              : []),
          ]
        )
      );
    }

    return {changed: false, changedFiles: []};
  }

  if (changedFiles.length === 0) {
    return {changed: false, changedFiles: []};
  }

  await fs.mkdir(referenceDir, {recursive: true});

  for (const [name, content] of outdated) {
    await writeFileAtomic(path.join(referenceDir, name), content);
  }

  for (const name of stale) {
    await fs.rm(path.join(referenceDir, name), {force: true});
  }

  if (readmeChanged) {
    await writeFileAtomic(readmePath, nextReadme);
  }

  return {changed: true, changedFiles};
}

function renderReferenceFiles(catalog: Catalog): Map<string, string> {
  const files = new Map<string, string>();

  for (const entry of catalog.entries) {
    files.set(`${entry.id}.md`, renderEntryPage(catalog, entry));
  }

  files.set(
    'any.md',
    renderRouterPage(catalog.router, ROUTES, ROUTE_SUMMARIES)
  );
  files.set('constants.md', renderErrorCodesPage(catalog.errorCodes));
  files.set('index.md', renderIndexPage(catalog));

  return files;
}

function renderReadme(readme: string, catalog: Catalog): string {
  const blocks = renderReadmeBlocks(catalog);
  const blockNames = Object.keys(README_BLOCK_MARKERS) as ReadmeBlock[];
  let next = readme;

  for (const block of blockNames) {
    next = replaceReadmeBlock(next, block, blocks[block]);
  }

  return next;
}

async function readReferenceFiles(
  referenceDir: string
): Promise<Map<string, string>> {
  const names = await readDirectory(referenceDir);
  const files = new Map<string, string>();

  for (const name of names.sort()) {
    files.set(name, await fs.readFile(path.join(referenceDir, name), 'utf8'));
  }

  return files;
}

async function readDirectory(dir: string): Promise<string[]> {
  try {
    return await fs.readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

function assertNoHandWrittenFiles(
  currentFiles: ReadonlyMap<string, string>
): void {
  const handWritten = [...currentFiles]
    .filter(([, content]) => !content.startsWith(GENERATED_MARKER))
    .map(
      ([name]) =>
        `${referenceFilePath(name)} is not generated by scripts/docs/generate.ts.`
    );

  if (handWritten.length === 0) {
    return;
  }

  throw new Error(
    formatIssues(
      `Non-generated files in ${REFERENCE_DIR}. Delete them or move hand-written docs outside this directory.`,
      handWritten
    )
  );
}

async function writeFileAtomic(
  filePath: string,
  content: string
): Promise<void> {
  const tempPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${randomUUID()}.tmp`
  );

  try {
    await fs.writeFile(tempPath, content, 'utf8');
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, {force: true}).catch(() => undefined);
    throw error;
  }
}

function referenceFilePath(name: string): string {
  return `${REFERENCE_DIR}/${name}`;
}

function formatIssues(message: string, issues: readonly string[]): string {
  return [message, ...issues.map((issue) => `- ${issue}`)].join('\n');
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');
  const {changed, changedFiles} = await generateDocs({check});

  if (check) {
    console.log('✅ Generated documentation is up to date');
  } else if (changed) {
    console.log(
      `✅ Wrote ${changedFiles.length} generated documentation files`
    );
  } else {
    console.log('✅ Generated documentation is already up to date');
  }
}

if (isMainModule(import.meta.url, process.argv[1])) {
  try {
    await main();
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}

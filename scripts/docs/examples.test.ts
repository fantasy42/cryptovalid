import type {
  CanonicalForm,
  ChainDoc,
  EntryDoc,
  ExportDoc,
  FormatDoc,
} from '../../docs/catalog/types.ts';
import type {ValidationResult} from '../../src/types.ts';

import {describe, expect, it} from 'vite-plus/test';

import {ENTRY_DOCS} from '../../docs/catalog/index.ts';
import {router} from '../../docs/catalog/router.ts';
import {validateAny} from '../../src/any/index.ts';
import {ROUTES} from '../../src/any/routes.ts';
import {ENTRIES} from '../entries.ts';

type Validator = (address: string) => ValidationResult<string>;

const CANONICAL_TRANSFORMS: Record<CanonicalForm, (input: string) => string> = {
  preserved: (input) => input,
  lowercase: (input) => input.toLowerCase(),
  'evm-normalized': (input) => `0x${input.slice(2).toLowerCase()}`,
};

interface FormatCase {
  entry: EntryDoc;
  format: FormatDoc<string>;
  validatorName: string;
  label: string;
}

interface AliasCase {
  entry: EntryDoc;
  aliasName: string;
  aliasOf: string;
  label: string;
}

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

function findChainDoc(id: string): ChainDoc {
  const doc = ENTRY_DOCS.find(
    (entry): entry is ChainDoc => entry.kind === 'chain' && entry.id === id
  );

  if (!doc) {
    throw new Error(`Catalog has no chain entry "${id}".`);
  }

  return doc;
}

function formatsFor(doc: EntryDoc): readonly FormatDoc<string>[] {
  return doc.kind === 'chain' ? doc.formats : findChainDoc(doc.target).formats;
}

function primaryExport(doc: EntryDoc): ExportDoc {
  const kind = doc.kind === 'chain' ? 'validator' : 'alias';
  const exportDoc = doc.exports.find((item) => item.kind === kind);

  if (!exportDoc) {
    throw new Error(`Entry "${doc.id}" must include a "${kind}" export.`);
  }

  return exportDoc;
}

function findExportOwner(entry: EntryDoc, name: string): EntryDoc {
  if (entry.exports.some((exportDoc) => exportDoc.name === name)) {
    return entry;
  }

  if (entry.kind === 'token-alias') {
    const target = findChainDoc(entry.target);

    if (target.exports.some((exportDoc) => exportDoc.name === name)) {
      return target;
    }
  }

  throw new Error(
    `Entry "${entry.id}" does not resolve export "${name}" in the entry or its target.`
  );
}

const formatCases: readonly FormatCase[] = ENTRY_DOCS.flatMap((entry) =>
  formatsFor(entry).map((format) => ({
    entry,
    format,
    validatorName: primaryExport(entry).name,
    label: `${entry.id} / ${format.id}`,
  }))
);

const aliasCases: readonly AliasCase[] = ENTRY_DOCS.flatMap((entry) =>
  entry.exports.flatMap((exportDoc) => {
    if (exportDoc.kind !== 'alias' || exportDoc.aliasOf === undefined) {
      return [];
    }

    return [
      {
        entry,
        aliasName: exportDoc.name,
        aliasOf: exportDoc.aliasOf,
        label: `${entry.id} / ${exportDoc.name} -> ${exportDoc.aliasOf}`,
      },
    ];
  })
);

const routerValidCases = router.examples.valid.map((example) => ({
  address: example.address,
  chains: example.chains,
  label: `${example.address} -> ${example.chains.join(', ')}`,
}));

const routerInvalidCases = router.examples.invalid.map((example) => ({
  address: example.address,
  code: example.code,
  label: `${example.address} -> ${example.code}`,
}));

const chainDocs = ENTRY_DOCS.filter(
  (entry): entry is ChainDoc => entry.kind === 'chain'
);

const routeCoverageCases = ROUTES.map((route, index) => ({
  order: index + 1,
  chains: route.validators.map(({chain}) => chain),
}));

describe('catalog examples', () => {
  it.each(formatCases)('$label', async ({entry, format, validatorName}) => {
    const module = await loadEntryModule(entry.id);
    const validate = module[validatorName] as Validator | undefined;

    expect(
      validate,
      `Entry "${entry.id}" must export the validator "${validatorName}".`
    ).toBeTypeOf('function');

    if (!validate) {
      return;
    }

    for (const address of format.examples.valid) {
      const description = `"${entry.id}" format "${format.id}" must accept "${address}" as ${format.resultType}.`;
      const result = validate(address);

      expect(result.isValid, description).toBe(true);

      if (result.isValid) {
        expect(result.type, description).toBe(format.resultType);
        expect(
          result.address,
          `${description} Canonical form must be "${format.canonicalization}".`
        ).toBe(CANONICAL_TRANSFORMS[format.canonicalization](address.trim()));
      }
    }

    for (const example of format.examples.invalid) {
      const description = `"${entry.id}" format "${format.id}" must reject "${example.address}" with ${example.code}.`;
      const result = validate(example.address);

      expect(result.isValid, description).toBe(false);

      if (!result.isValid) {
        expect(result.code, description).toBe(example.code);
      }
    }
  });
});

describe('alias exports', () => {
  it.each(aliasCases)('$label', async ({entry, aliasName, aliasOf}) => {
    const aliasModule = await loadEntryModule(entry.id);
    const aliasValidator = aliasModule[aliasName] as Validator | undefined;
    const owner = findExportOwner(entry, aliasOf);
    const ownerModule = await loadEntryModule(owner.id);
    const targetValidator = ownerModule[aliasOf] as Validator | undefined;

    expect(
      aliasValidator,
      `Entry "${entry.id}" must export the alias "${aliasName}".`
    ).toBeTypeOf('function');
    expect(
      targetValidator,
      `Entry "${owner.id}" must export "${aliasOf}".`
    ).toBeTypeOf('function');

    if (!aliasValidator || !targetValidator) {
      return;
    }

    for (const format of formatsFor(entry)) {
      const addresses = [
        ...format.examples.valid,
        ...format.examples.invalid.map((example) => example.address),
      ];

      for (const address of addresses) {
        expect(
          aliasValidator(address),
          `"${aliasName}" must match "${aliasOf}" for "${address}".`
        ).toEqual(targetValidator(address));
      }
    }
  });
});

describe('router examples', () => {
  it.each(routerValidCases)('$label', ({address, chains}) => {
    const description = `Router must accept "${address}" on ${chains.join(', ')}.`;
    const result = validateAny(address);

    expect(result.isValid, description).toBe(true);

    if (result.isValid) {
      expect(result.chains, description).toEqual(chains);
    }
  });

  it.each(routerInvalidCases)('$label', ({address, code}) => {
    const description = `Router must reject "${address}" with ${code}.`;
    const result = validateAny(address);

    expect(result.isValid, description).toBe(false);

    if (!result.isValid) {
      expect(result.code, description).toBe(code);
    }
  });
});

describe('router example coverage', () => {
  // The example tests iterate examples, so a newly added route with no catalog
  // example would pass every suite. Iterate the routes instead and require one
  // valid example whose exact `chains` array names a chain from the route.
  it.each(routeCoverageCases)(
    'route $order has a valid router example',
    ({chains}) => {
      const covered = router.examples.valid.some((example) =>
        example.chains.some((chain) => chains.includes(chain))
      );

      expect(
        covered,
        `Route ${chains.join(', ')} has no valid example in docs/catalog/router.ts; add one with the exact \`chains\` array.`
      ).toBe(true);
    }
  );
});

describe('router predicate coverage', () => {
  // Guards the router's core invariant: a route predicate must never reject an
  // address its validator accepts. The corpus is the chain catalog itself, so
  // adding a catalog example without widening `src/utils/addressFormats.ts`
  // fails here instead of shipping a silent router false negative.
  it.each(chainDocs)('$chain chain examples are routed', (doc) => {
    const route = ROUTES.find((candidate) =>
      candidate.validators.some(({chain}) => chain === doc.chain)
    );

    expect(
      route,
      `Router has no route for chain "${doc.chain}" (${doc.id}).`
    ).toBeDefined();

    if (!route) {
      return;
    }

    const validator = route.validators.find(({chain}) => chain === doc.chain);

    expect(
      validator,
      `Route for "${doc.chain}" must include a ${doc.chain} validator.`
    ).toBeDefined();

    if (!validator) {
      return;
    }

    for (const format of doc.formats) {
      for (const address of format.examples.valid) {
        const description = `"${doc.chain}" (${doc.id}) format "${format.id}" example "${address}"`;
        const expected = validator.validate(address);

        expect(
          expected.isValid,
          `${description} must be accepted by its chain validator.`
        ).toBe(true);

        if (!expected.isValid) {
          continue;
        }

        expect(
          route.predicate(address),
          `${description} must match its route predicate; update src/utils/addressFormats.ts.`
        ).toBe(true);

        const result = validateAny(address);

        expect(
          result.isValid,
          `${description} must be accepted by validateAny.`
        ).toBe(true);

        if (result.isValid) {
          expect(
            result.chains,
            `${description} must report "${doc.chain}".`
          ).toContain(doc.chain);
          expect(
            result.address,
            `${description} must expose the chain validator's canonical address "${expected.address}".`
          ).toBe(expected.address);
        }
      }
    }
  });
});

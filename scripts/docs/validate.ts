import type {
  AliasDoc,
  CanonicalForm,
  Catalog,
  ChainDoc,
  ChecksumKind,
  EntryDoc,
  ErrorCodeDoc,
  ExportDoc,
  ExportKind,
  FormatDoc,
  NetworkScope,
  Reference,
  RouterDoc,
} from '../../docs/catalog/types.ts';
import type {SupportedChain} from '../../src/any/types.ts';

import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  COMMON_NOT_VERIFIED,
} from '../../docs/catalog/common.ts';
import {ROUTES} from '../../src/any/routes.ts';
import {ValidationErrorCodes} from '../../src/constants.ts';

const KEBAB_CASE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SUMMARY_LENGTH = 240;

const CHECKSUM_KINDS: ReadonlySet<ChecksumKind> = new Set([
  'none',
  'verified',
  'conditional',
]);
const NETWORK_SCOPES: ReadonlySet<NetworkScope> = new Set([
  'mainnet-only',
  'testnet-only',
  'mainnet-and-testnet',
  'network-agnostic',
]);
const CANONICAL_FORMS: ReadonlySet<CanonicalForm> = new Set([
  'preserved',
  'lowercase',
  'evm-normalized',
]);
const EXPORT_KINDS: ReadonlySet<ExportKind> = new Set([
  'validator',
  'batch',
  'alias',
]);

const SUPPORTED_CHAINS: ReadonlySet<SupportedChain> = new Set(
  ROUTES.flatMap((route) => route.validators.map(({chain}) => chain))
);
const VALID_ERROR_CODES: ReadonlySet<string> = new Set(
  Object.values(ValidationErrorCodes)
);

/**
 * Validates a documentation catalog without reading or writing any files.
 *
 * @param catalog - Catalog to validate.
 * @returns Human-readable issues, empty when the catalog is valid.
 */
export function validateCatalog(catalog: Catalog): string[] {
  const errors: string[] = [];
  const entriesById = new Map<string, EntryDoc>();
  const chainDocs = new Map<string, ChainDoc>();
  const chainLabels = new Set<string>();

  if (!Array.isArray(catalog.entries)) {
    errors.push('Catalog entries must be an array.');
  } else {
    for (const entry of catalog.entries) {
      validateEntryBasics(errors, entry, entriesById, chainDocs, chainLabels);
    }

    for (const entry of catalog.entries) {
      if (typeof entry !== 'object' || entry === null) {
        continue;
      }

      if (entry.kind === 'chain') {
        validateChainEntry(errors, entry);
      } else if (entry.kind === 'token-alias') {
        validateAliasEntry(errors, entry, chainDocs);
      }
    }
  }

  if (catalog.router === null || catalog.router === undefined) {
    errors.push('Catalog router documentation is required.');
  } else {
    validateRouter(errors, catalog.router);
  }

  if (!Array.isArray(catalog.errorCodes)) {
    errors.push('Catalog error codes must be an array.');
  } else {
    validateErrorCodes(errors, catalog.errorCodes);
  }

  return errors;
}

function validateEntryBasics(
  errors: string[],
  entry: EntryDoc,
  entriesById: Map<string, EntryDoc>,
  chainDocs: Map<string, ChainDoc>,
  chainLabels: Set<string>
): void {
  if (typeof entry !== 'object' || entry === null) {
    errors.push('Every catalog entry must be an object.');
    return;
  }

  if (!isNonEmptyString(entry.id)) {
    errors.push('Every catalog entry must have a non-empty id.');
    return;
  }

  const path = `Entry "${entry.id}"`;

  if (!KEBAB_CASE_ID.test(entry.id)) {
    errors.push(`${path} id must be lowercase kebab-case.`);
  }

  if (entriesById.has(entry.id)) {
    errors.push(`${path} id is duplicated.`);
  } else {
    entriesById.set(entry.id, entry);
  }

  checkText(errors, `${path} title`, entry.title);
  checkText(errors, `${path} summary`, entry.summary, MAX_SUMMARY_LENGTH);
  validateStringList(errors, `${path} limitations`, entry.limitations);

  if (entry.related !== undefined) {
    validateStringList(errors, `${path} related`, entry.related);
  }

  validateReferences(errors, `${path} references`, entry.references);

  if (entry.kind === 'chain') {
    if (!isNonEmptyString(entry.chain)) {
      errors.push(`${path} chain must be a non-empty string.`);
    } else if (!SUPPORTED_CHAINS.has(entry.chain)) {
      errors.push(
        `${path} chain "${entry.chain}" is not a SupportedChain value.`
      );
    } else if (chainLabels.has(entry.chain)) {
      errors.push(
        `${path} chain "${entry.chain}" is documented more than once.`
      );
    } else {
      chainLabels.add(entry.chain);
    }

    if (!chainDocs.has(entry.id)) {
      chainDocs.set(entry.id, entry);
    }
  } else if (entry.kind === 'token-alias') {
    checkText(errors, `${path} target`, entry.target);
  } else {
    errors.push(`${path} has an unsupported kind.`);
  }
}

function validateChainEntry(errors: string[], doc: ChainDoc): void {
  const path = `Entry "${doc.id}"`;
  const hasChecksum = validateFormats(errors, path, doc.formats);

  validateNotVerified(
    errors,
    `${path} notVerified`,
    doc.notVerified,
    requiredStatements(hasChecksum)
  );

  validateExports(errors, path, doc.exports, {
    aliasTargets: exportKindMap(doc.exports),
    requiredDirectKind: 'validator',
    singleFormat: Array.isArray(doc.formats) && doc.formats.length === 1,
  });
}

function validateAliasEntry(
  errors: string[],
  doc: AliasDoc,
  chainDocs: ReadonlyMap<string, ChainDoc>
): void {
  const path = `Entry "${doc.id}"`;
  const target = chainDocs.get(doc.target);

  if (!target) {
    errors.push(`${path} target "${doc.target}" must reference a chain entry.`);
  }

  const targetFormats = target?.formats;
  const targetHasChecksum =
    Array.isArray(targetFormats) &&
    targetFormats.some(
      (format) =>
        typeof format === 'object' &&
        format !== null &&
        hasVerifiedChecksum(format)
    );

  if (target && (!Array.isArray(targetFormats) || targetFormats.length !== 1)) {
    errors.push(
      `${path} target "${doc.target}" must define exactly one format.`
    );
  }

  const required = [...COMMON_NOT_VERIFIED, ALIAS_NOT_VERIFIED];
  if (targetHasChecksum) {
    required.push(CHECKSUM_NOT_OWNERSHIP);
  }

  validateNotVerified(errors, `${path} notVerified`, doc.notVerified, required);

  const aliasTargets = exportKindMap(doc.exports);

  if (target) {
    for (const [name, kind] of exportKindMap(target.exports)) {
      if (!aliasTargets.has(name)) {
        aliasTargets.set(name, kind);
      }
    }
  }

  validateExports(errors, path, doc.exports, {
    aliasTargets,
    requiredDirectKind: 'alias',
    singleFormat: Array.isArray(targetFormats) && targetFormats.length === 1,
  });
}

function validateFormats(
  errors: string[],
  entryPath: string,
  formats: readonly FormatDoc<string>[]
): boolean {
  if (!Array.isArray(formats) || formats.length === 0) {
    errors.push(`${entryPath} must define at least one format.`);
    return false;
  }

  const ids = new Set<string>();
  let hasChecksum = false;

  formats.forEach((format, index) => {
    if (typeof format !== 'object' || format === null) {
      errors.push(`${entryPath} format ${index + 1} must be an object.`);
      return;
    }

    const label = isNonEmptyString(format.id)
      ? `format "${format.id}"`
      : `format ${index + 1}`;
    const path = `${entryPath} ${label}`;

    if (!isNonEmptyString(format.id)) {
      errors.push(`${path} must have a non-empty id.`);
    } else if (!KEBAB_CASE_ID.test(format.id)) {
      errors.push(`${path} id must be lowercase kebab-case.`);
    } else if (ids.has(format.id)) {
      errors.push(`${path} id is duplicated.`);
    } else {
      ids.add(format.id);
    }

    checkText(errors, `${path} label`, format.label);
    checkText(errors, `${path} summary`, format.summary, MAX_SUMMARY_LENGTH);
    checkText(errors, `${path} resultType`, format.resultType);
    checkText(errors, `${path} encoding`, format.encoding);

    if (!Array.isArray(format.checks) || format.checks.length === 0) {
      errors.push(`${path} checks must contain at least one phrase.`);
    } else {
      format.checks.forEach((check: string, checkIndex: number) => {
        if (!isNonEmptyString(check)) {
          errors.push(
            `${path} checks[${checkIndex}] must be a non-empty string.`
          );
        }
      });
    }

    if (!CHECKSUM_KINDS.has(format.checksum)) {
      errors.push(
        `${path} checksum must be "none", "verified", or "conditional".`
      );
    }

    if (format.checksum === 'conditional') {
      if (!isNonEmptyString(format.checksumNote)) {
        errors.push(
          `${path} checksumNote is required when checksum is "conditional".`
        );
      }
    } else if (format.checksumNote !== undefined) {
      if (!isNonEmptyString(format.checksumNote)) {
        errors.push(`${path} checksumNote must be a non-empty string.`);
      } else if (CHECKSUM_KINDS.has(format.checksum)) {
        errors.push(
          `${path} checksumNote is only allowed when checksum is "conditional".`
        );
      }
    }

    if (format.checksum === 'verified' || format.checksum === 'conditional') {
      hasChecksum = true;
    }

    validateNetwork(errors, path, format.network);
    validateCanonicalization(errors, path, format.canonicalization);
    validateExamples(errors, path, format);

    if (format.limitations !== undefined) {
      validateStringList(errors, `${path} limitations`, format.limitations);
    }
  });

  return hasChecksum;
}

function validateNetwork(
  errors: string[],
  path: string,
  network: FormatDoc<string>['network']
): void {
  if (typeof network !== 'object' || network === null) {
    errors.push(`${path} network is required.`);
    return;
  }

  if (!NETWORK_SCOPES.has(network.scope)) {
    errors.push(`${path} network scope is not recognized.`);
  } else if (
    (network.scope === 'network-agnostic' ||
      network.scope === 'mainnet-and-testnet') &&
    !isNonEmptyString(network.note)
  ) {
    errors.push(
      `${path} network note is required for scope "${network.scope}".`
    );
  }

  if (network.note !== undefined && !isNonEmptyString(network.note)) {
    errors.push(`${path} network note must be a non-empty string.`);
  }
}

function validateCanonicalization(
  errors: string[],
  path: string,
  canonicalization: FormatDoc<string>['canonicalization']
): void {
  if (!CANONICAL_FORMS.has(canonicalization)) {
    errors.push(`${path} canonicalization is not recognized.`);
  }
}

function validateExamples(
  errors: string[],
  path: string,
  format: FormatDoc<string>
): void {
  const examples = format.examples;

  if (typeof examples !== 'object' || examples === null) {
    errors.push(`${path} examples are required.`);
    return;
  }

  if (!Array.isArray(examples.valid) || examples.valid.length === 0) {
    errors.push(`${path} must include at least one valid example.`);
  } else {
    examples.valid.forEach((address, index) => {
      if (!isNonEmptyString(address)) {
        errors.push(`${path} valid[${index}] must be a non-empty address.`);
      }
    });
  }

  if (!Array.isArray(examples.invalid) || examples.invalid.length === 0) {
    errors.push(`${path} must include at least one invalid example.`);
    return;
  }

  examples.invalid.forEach((example, index) => {
    if (!isNonEmptyString(example?.address)) {
      errors.push(`${path} invalid[${index}] must have a non-empty address.`);
    }
    if (!VALID_ERROR_CODES.has(example?.code)) {
      errors.push(
        `${path} invalid[${index}] code "${String(example?.code)}" is not a ValidationErrorCodes member.`
      );
    }
  });
}

interface ExportValidationContext {
  aliasTargets: ReadonlyMap<string, ExportKind>;
  /** Kind that must appear at least once as a single-address export. */
  requiredDirectKind: Exclude<ExportKind, 'batch'>;
  singleFormat: boolean;
}

function validateExports(
  errors: string[],
  path: string,
  exports: readonly ExportDoc[],
  context: ExportValidationContext
): void {
  if (!Array.isArray(exports) || exports.length === 0) {
    errors.push(`${path} must define at least one export.`);
    return;
  }

  const names = new Set<string>();
  let hasValidator = false;
  let hasAlias = false;
  let hasBatch = false;

  exports.forEach((doc, index) => {
    if (!isNonEmptyString(doc?.name)) {
      errors.push(`${path} export ${index + 1} must have a non-empty name.`);
      return;
    }

    const itemPath = `${path} export "${doc.name}"`;

    if (names.has(doc.name)) {
      errors.push(`${itemPath} is duplicated.`);
    } else {
      names.add(doc.name);
    }

    checkText(errors, `${itemPath} summary`, doc.summary, MAX_SUMMARY_LENGTH);

    if (!EXPORT_KINDS.has(doc.kind)) {
      errors.push(`${itemPath} kind must be "validator", "batch", or "alias".`);
    } else if (doc.kind === 'batch') {
      hasBatch = true;
    } else if (doc.kind === 'validator') {
      hasValidator = true;
    } else {
      hasAlias = true;
    }

    if (doc.kind === 'alias') {
      if (!isNonEmptyString(doc.aliasOf)) {
        errors.push(`${itemPath} aliasOf is required for alias exports.`);
      } else if (doc.aliasOf === doc.name) {
        errors.push(
          `${itemPath} aliasOf must not reference the export itself.`
        );
      } else {
        const targetKind = context.aliasTargets.get(doc.aliasOf);

        if (targetKind === undefined) {
          errors.push(
            `${itemPath} aliasOf "${doc.aliasOf}" does not resolve to an export in the entry or its target.`
          );
        } else if (targetKind === 'batch') {
          errors.push(
            `${itemPath} aliasOf "${doc.aliasOf}" must reference a "validator" or "alias" export, not a batch export.`
          );
        }
      }

      if (!context.singleFormat) {
        errors.push(
          `${itemPath} is an alias, but aliases require a single-format target.`
        );
      }
    } else if (doc.aliasOf !== undefined) {
      errors.push(
        `${itemPath} aliasOf is only allowed on exports of kind "alias".`
      );
    }
  });

  if (context.requiredDirectKind === 'validator' && !hasValidator) {
    errors.push(`${path} must include at least one "validator" export.`);
  }

  if (context.requiredDirectKind === 'alias' && !hasAlias) {
    errors.push(`${path} must include at least one "alias" export.`);
  }

  if (!hasBatch) {
    errors.push(`${path} must include at least one "batch" export.`);
  }
}

function validateRouter(errors: string[], doc: RouterDoc): void {
  const path = 'Router "any"';

  if (doc.id !== 'any') {
    errors.push(`${path} id must be "any".`);
  }

  checkText(errors, `${path} title`, doc.title);
  checkText(errors, `${path} summary`, doc.summary, MAX_SUMMARY_LENGTH);
  validateStringList(errors, `${path} limitations`, doc.limitations);
  validateReferences(errors, `${path} references`, doc.references);
  validateNotVerified(
    errors,
    `${path} notVerified`,
    doc.notVerified,
    COMMON_NOT_VERIFIED
  );
  validateExports(errors, path, doc.exports, {
    aliasTargets: exportKindMap(doc.exports),
    requiredDirectKind: 'validator',
    singleFormat: false,
  });

  const examples = doc.examples;
  if (typeof examples !== 'object' || examples === null) {
    errors.push(`${path} examples are required.`);
    return;
  }

  if (!Array.isArray(examples.valid) || examples.valid.length === 0) {
    errors.push(`${path} must include at least one valid example.`);
  } else {
    examples.valid.forEach((example, index) => {
      const examplePath = `${path} valid[${index}]`;
      checkText(errors, `${examplePath} address`, example?.address);

      if (!Array.isArray(example?.chains) || example.chains.length === 0) {
        errors.push(`${examplePath} chains must be a non-empty array.`);
        return;
      }

      const seen = new Set<string>();
      for (const chain of example.chains) {
        if (!SUPPORTED_CHAINS.has(chain)) {
          errors.push(
            `${examplePath} chain "${String(chain)}" is not a SupportedChain value.`
          );
        } else if (seen.has(chain)) {
          errors.push(`${examplePath} chain "${chain}" is duplicated.`);
        } else {
          seen.add(chain);
        }
      }
    });
  }

  if (!Array.isArray(examples.invalid) || examples.invalid.length === 0) {
    errors.push(`${path} must include at least one invalid example.`);
    return;
  }

  examples.invalid.forEach((example, index) => {
    const examplePath = `${path} invalid[${index}]`;
    checkText(errors, `${examplePath} address`, example?.address);
    if (!VALID_ERROR_CODES.has(example?.code)) {
      errors.push(
        `${examplePath} code "${String(example?.code)}" is not a ValidationErrorCodes member.`
      );
    }
  });
}

function validateErrorCodes(
  errors: string[],
  codes: readonly ErrorCodeDoc[]
): void {
  if (codes.length === 0) {
    errors.push('Error codes must contain at least one description.');
    return;
  }

  const seen = new Set<string>();

  codes.forEach((doc, index) => {
    const path = `Error code ${index + 1}`;

    if (typeof doc !== 'object' || doc === null) {
      errors.push(`${path} must be an object.`);
      return;
    }

    if (!isNonEmptyString(doc.code)) {
      errors.push(`${path} must have a non-empty code.`);
    } else {
      if (!VALID_ERROR_CODES.has(doc.code)) {
        errors.push(
          `${path} "${doc.code}" is not a ValidationErrorCodes member.`
        );
      }
      if (seen.has(doc.code)) {
        errors.push(`${path} "${doc.code}" is duplicated.`);
      }
      seen.add(doc.code);
    }

    checkText(errors, `${path} description`, doc.description);
  });
}

function validateReferences(
  errors: string[],
  path: string,
  references: readonly Reference[]
): void {
  if (!Array.isArray(references) || references.length === 0) {
    errors.push(`${path} must include at least one reference.`);
    return;
  }

  const urls = new Set<string>();

  references.forEach((reference, index) => {
    const referencePath = `${path}[${index}]`;

    if (typeof reference !== 'object' || reference === null) {
      errors.push(`${referencePath} must be an object.`);
      return;
    }

    checkText(errors, `${referencePath} title`, reference.title);

    if (!isHttpsUrl(reference.url)) {
      errors.push(`${referencePath} URL must be an absolute HTTPS URL.`);
    } else if (urls.has(reference.url)) {
      errors.push(`${referencePath} URL "${reference.url}" is duplicated.`);
    } else {
      urls.add(reference.url);
    }
  });
}

function validateNotVerified(
  errors: string[],
  path: string,
  statements: readonly string[],
  required: readonly string[]
): void {
  if (!Array.isArray(statements)) {
    errors.push(`${path} must be an array of statements.`);
    return;
  }

  statements.forEach((statement, index) => {
    if (!isNonEmptyString(statement)) {
      errors.push(`${path}[${index}] must be a non-empty string.`);
    }
  });

  for (const statement of required) {
    if (!statements.includes(statement)) {
      errors.push(`${path} must include the shared statement: "${statement}"`);
    }
  }
}

function validateStringList(
  errors: string[],
  path: string,
  values: readonly string[]
): void {
  if (!Array.isArray(values)) {
    errors.push(`${path} must be an array.`);
    return;
  }

  values.forEach((value, index) => {
    if (!isNonEmptyString(value)) {
      errors.push(`${path}[${index}] must be a non-empty string.`);
    }
  });
}

function requiredStatements(hasChecksum: boolean): readonly string[] {
  return hasChecksum
    ? [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP]
    : COMMON_NOT_VERIFIED;
}

function hasVerifiedChecksum(format: FormatDoc<string>): boolean {
  return format.checksum === 'verified' || format.checksum === 'conditional';
}

function exportKindMap(
  exports: readonly ExportDoc[] | undefined
): Map<string, ExportKind> {
  const kinds = new Map<string, ExportKind>();

  if (!Array.isArray(exports)) {
    return kinds;
  }

  for (const doc of exports) {
    if (isNonEmptyString(doc?.name) && EXPORT_KINDS.has(doc.kind)) {
      kinds.set(doc.name, doc.kind);
    }
  }

  return kinds;
}

function checkText(
  errors: string[],
  path: string,
  value: unknown,
  maxLength?: number
): boolean {
  if (!isNonEmptyString(value)) {
    errors.push(`${path} must be a non-empty string.`);
    return false;
  }

  if (maxLength !== undefined && value.length > maxLength) {
    errors.push(`${path} must be at most ${maxLength} characters.`);
    return false;
  }

  return true;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

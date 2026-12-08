import type {ValidationErrorCode} from '../../src/constants.ts';
import type {SupportedChain} from '../../src/any/types.ts';

export interface Reference {
  title: string;
  url: string;
}

export type NetworkScope =
  | 'mainnet-only'
  | 'testnet-only'
  | 'mainnet-and-testnet'
  | 'network-agnostic';

export interface NetworkDoc {
  scope: NetworkScope;
  /** Required when the scope needs a sentence (for example network-agnostic). */
  note?: string;
}

export type ChecksumKind = 'none' | 'verified' | 'conditional';

export type CanonicalForm = 'preserved' | 'lowercase' | 'evm-normalized';

export interface InvalidExample {
  address: string;
  code: ValidationErrorCode;
}

export interface FormatDoc<Type extends string> {
  /** Stable kebab-case id, unique within the entry. */
  id: string;
  /** Human label, for example 'P2PKH' or 'Bech32 v0'. */
  label: string;
  /** The value returned in `result.type` on success. */
  resultType: Type;
  /** One sentence shown under the format heading. */
  summary: string;
  /** For example 'Base58Check', 'Bech32', 'Bech32m', 'Hex', 'Base32'. */
  encoding: string;
  /** Checks the validator actually performs, as short phrases. */
  checks: readonly string[];
  checksum: ChecksumKind;
  /** Required when checksum is 'conditional'; not allowed otherwise. */
  checksumNote?: string;
  network: NetworkDoc;
  canonicalization: CanonicalForm;
  /** Optional known limitations for this format. */
  limitations?: readonly string[];
  examples: {
    valid: readonly string[];
    invalid: readonly InvalidExample[];
  };
}

export type ExportKind = 'validator' | 'batch' | 'alias';

export interface ExportDoc {
  name: string;
  kind: ExportKind;
  summary: string;
  /** For kind 'alias': the export this one aliases; must be a validator or alias. */
  aliasOf?: string;
}

interface BaseDoc {
  /** Entry name, matching scripts/entries.ts, for example 'btc'. */
  id: string;
  title: string;
  summary: string;
  exports: readonly ExportDoc[];
  notVerified: readonly string[];
  limitations: readonly string[];
  references: readonly Reference[];
  related?: readonly string[];
}

export interface ChainDoc<Type extends string = string> extends BaseDoc {
  kind: 'chain';
  chain: SupportedChain;
  formats: readonly FormatDoc<Type>[];
}

export interface AliasDoc extends BaseDoc {
  kind: 'token-alias';
  /** Catalog id of the chain whose formats this alias composes. */
  target: string;
}

export type EntryDoc = ChainDoc<string> | AliasDoc;

export interface RouterDoc {
  id: 'any';
  title: string;
  summary: string;
  exports: readonly ExportDoc[];
  notVerified: readonly string[];
  limitations: readonly string[];
  references: readonly Reference[];
  examples: {
    valid: readonly {address: string; chains: readonly SupportedChain[]}[];
    invalid: readonly InvalidExample[];
  };
}

export interface ErrorCodeDoc {
  code: ValidationErrorCode;
  description: string;
}

/** Everything the catalog validator and renderers operate on. */
export interface Catalog {
  entries: readonly EntryDoc[];
  router: RouterDoc;
  errorCodes: readonly ErrorCodeDoc[];
}

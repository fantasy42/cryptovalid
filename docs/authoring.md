# Authoring guide

This is the authoritative procedure for changing anything a reader of the generated reference sees: validator behavior, catalog facts, JSDoc, README tables, routes, error codes, and these policy pages. [`AGENTS.md`](../AGENTS.md) records repository invariants; [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md) records the pull-request workflow. Both point here instead of repeating this procedure.

Two rules govern every change:

- The catalog describes what the code does, not what a standard says it should do. Where behavior differs from a standard, document the behavior as a limitation.
- Every documented format has an executable example; every other catalog fact has a primary source or a code reference. Review carries the rest; the generator cannot prove a prose sentence true.

## Change pipeline

Run this sequence for every documented change. The recipes below add only the task-specific steps.

1. Confirm or change shipped behavior and its tests first. A catalog entry that disagrees with `src` is wrong by definition.
2. Update the affected catalog entry in `docs/catalog/entries/`, plus `docs/catalog/router.ts` or `docs/catalog/error-codes.ts` when the change reaches them.
3. Update public JSDoc in `src`: a one-sentence summary, `@param`, `@returns`, `@throws {TypeError}` on batches, and the absolute `@see` page link.
4. Run `vp run docs:gen`. It validates the catalog before writing, so a bad entry fails without changing the repository.
5. Run `vp test scripts/docs`. It executes every example and checks export parity, chain-label coverage, JSDoc links, and that the generated files are current.
6. Review the generated diff; never hand-edit `docs/reference/*.md` or the text between the README `docs:*` markers. Commit the catalog and the regenerated files together.
7. Run `vp run docs:check` and the repository checks in the [Done checklist](#done-checklist).

Done when `vp test scripts/docs` and `vp run docs:check` pass and the generated diff is committed.

## Recipes

### Add a chain validator

1. Implement `src/chains/<id>.ts` with `createValidator` and `createBatchValidator`. Export the address type, result type, `validate<Chain>`, and `validate<Chain>Batch`; add the JSDoc required by the pipeline.
2. Register the entry in `scripts/entries.ts` and add it to the expected list in `scripts/entries.test.ts`.
3. Re-export the values and types from `src/index.ts`. Keep `any` subpath-only.
4. Add a predicate to `src/utils/addressFormats.ts`. It must accept every format the validator accepts; a superset is fine.
5. Add the route to `src/any/routes.ts`, the chain label to `SupportedChain` in `src/any/types.ts`, and a summary to `ROUTE_SUMMARIES` at the same index. Keep specific formats before broad shapes and the broad Solana route last.
6. Add `tests/chains/<id>.test.ts` with positive, negative (length, charset, checksum, wrong network), and edge cases (empty, whitespace, maximum length, leading zeros). Add valid, invalid, and cross-chain cases to `tests/any/any.test.ts`.
7. Add `docs/catalog/entries/<id>.ts` with `defineChainDoc<AddressType>({...})`, then register it in `docs/catalog/index.ts` in documentation order.
8. Write every format with the fields in the [catalog reference](#catalog-reference), at least one valid and one invalid example, primary-source references, the shared statements, and real limitations. Keep JSDoc and the catalog in agreement.
9. Update [`docs/security-model.md`](security-model.md) when the new chain adds a network scope or checksum rule.
10. Run the [change pipeline](#change-pipeline).

Done when every format has executable valid and invalid examples, `vp test scripts/docs` passes, and the generated page is committed.

### Change a validator or format

1. Change the implementation and its tests first.
2. Re-read the affected fields against the code: `checks`, `checksum`, `checksumNote`, `network`, `canonicalization`, and `limitations`.
3. Update examples when a vector or error code changes.
4. If predicate coverage changes, update `src/utils/addressFormats.ts` and the cross-chain tests. The predicate must remain a superset of the validator's accepted formats.
5. Run the pipeline. Update [`docs/security-model.md`](security-model.md) when a network or checksum claim changes.

A new `result.type` is a public type change. Rejecting an address that previously passed is breaking; accepting a new format is additive. See [Versioning](versioning.md).

### Add or change an alias

Same-file alias (`validateERC20`, `validateBEP20`, `validateMatic`, `validateTRC20`):

1. Export the wrapper and its batch from the chain file.
2. Add `{kind: 'alias', aliasOf, summary}` and the batch export to that chain's catalog entry.

Token alias (`usdt-erc20`, `usdt-bep20`, `usdt-trc20`):

1. Create `src/aliases/<id>.ts` that delegates to the target export and has the required JSDoc.
2. Register it in `scripts/entries.ts`, update `scripts/entries.test.ts`, and re-export it from `src/index.ts`.
3. Add a `kind: 'token-alias'` catalog entry with `target`, the alias and batch exports, `COMMON_NOT_VERIFIED`, `ALIAS_NOT_VERIFIED`, `CHECKSUM_NOT_OWNERSHIP` when the target checks a checksum, a network limitation, and `related`.

Rules for both shapes:

- The target must have exactly one format; this keeps the documented success `type` unambiguous.
- `aliasOf` must resolve to a `validator` or `alias` export in the same entry or the target chain.
- The alias equality test runs the alias and its target on every example of the target format and requires identical results.
- A token-alias page renders the target's formats and merges the target's references after its own; it never copies a format table.

When a token exists on several networks, add a limitation that names the network the alias covers. This is a content rule; no test checks the wording.

### Add or change a route

1. Add or update the predicate in `src/utils/addressFormats.ts`.
2. Add or update the route in `src/any/routes.ts`. Keep specific-first order and keep the broad Solana route last.
3. Add the summary to `ROUTE_SUMMARIES` at the same index.
4. Add or update router examples in `docs/catalog/router.ts`: one valid example per route with the exact `chains` array, and an invalid example for each documented failure path.
5. Update `src/any/types.ts` only when a chain label is new; then add the chain's catalog entry.
6. Run the pipeline and `vp test tests/any`.
7. Route order, route membership, multi-match behavior, and first-failure precedence are contract. Update [`docs/security-model.md`](security-model.md) when the guarantee text changes and call the change out in the release notes.

### Add or change an error code

1. Add or rename the constant in `src/constants.ts`. Declaration order is the public order.
2. Add exactly one description in `docs/catalog/error-codes.ts` at the matching position.
3. Run the pipeline. The parity test fails on a missing, extra, or out-of-order description.
4. Update [`docs/security-model.md`](security-model.md) when the code changes a documented guarantee or the shared input failures. Call a rename or removal out in the release notes.

### Change documented text or JSDoc

- Catalog text: run the pipeline.
- Policy page: edit [`docs/security-model.md`](security-model.md) or [`docs/versioning.md`](versioning.md); no generation is needed. Run `vp check` and `vp test`.
- JSDoc only: run `vp test scripts/docs` (the link test) and `vp check`.

## Catalog reference

The catalog is build-time data under `docs/catalog`. No shipped module may import it; `scripts/docs/catalog.test.ts` fails if any file under `src` mentions `docs/catalog`. The only runtime import from `src` into the catalog is the `ValidationErrorCodes` value, used to pin exact code names.

### Where a fact lives

| Fact | Source of truth | Generated or checked by |
| --- | --- | --- |
| Format, checks, network scope, checksum, canonical form, examples | `docs/catalog/entries/*.ts` | `docs/reference/*.md`, README tables, `scripts/docs/examples.test.ts` |
| Export names and kinds | The entry module, mirrored in the catalog | `scripts/docs/catalog.test.ts` |
| Router routes and route order | `src/any/routes.ts` | `docs/reference/any.md` |
| Route summaries | `docs/catalog/router.ts` | `docs/reference/any.md` |
| Error-code names | `src/constants.ts` | `docs/reference/constants.md`, README |
| Error-code descriptions | `docs/catalog/error-codes.ts` | `docs/reference/constants.md`, README |
| Validator behavior | `src/chains/*.ts`, `src/aliases/*.ts`, `src/utils/*` | Catalog examples and tests; the catalog never overrides behavior |
| Security guarantees | [`docs/security-model.md`](security-model.md) | Review; linked from the reference index |
| Versioning and compatibility | [`docs/versioning.md`](versioning.md) | Review |
| Shipped type documentation | JSDoc in `src/**` | `scripts/docs/links.test.ts` and the built `.d.ts` |
| README prose outside the markers | `README.md` | Review |
| README tables | Generated from the catalog | `vp run docs:check` |
| Documentation map | [`docs/README.md`](README.md) | Review |

Never edit `docs/reference/*.md` or the three README tables. Edit the source above them and regenerate.

### Catalog layout

```text
docs/catalog/
  types.ts          schema and unions
  define.ts         typed helpers
  common.ts         shared statements and repository URLs
  index.ts          ordered ENTRY_DOCS registry
  entries/<id>.ts   one file per chain or token alias
  router.ts         router metadata and ROUTE_SUMMARIES
  error-codes.ts    one description per ValidationErrorCodes member
```

`ENTRY_DOCS` in `docs/catalog/index.ts` is documentation order (Bitcoin first), not file order. Register a new entry there; the generated index and README follow that order.

Use the typed helpers:

- `defineChainDoc<AddressType>({...})` for a chain entry.
- `defineAliasDoc({...})` for a token-alias entry.
- `defineRouterDoc({...})` for the router entry.
- `defineErrorCodes([...])` for the error-code descriptions.

Pass the imported address type explicitly:

```ts
import type {BitcoinAddressType} from '../../../src/chains/btc.ts';

import {defineChainDoc} from '../define.ts';

export const btc = defineChainDoc<BitcoinAddressType>({
  kind: 'chain',
  id: 'btc',
  // ...
});
```

`defineChainDoc<string>` compiles but disables the `resultType` check. `scripts/docs/typeChecks.ts` pins the guarantee with `@ts-expect-error`; do not weaken it.

### Entry fields

| Field | Rule |
| --- | --- |
| `kind` | `'chain'` or `'token-alias'`. |
| `id` | Lowercase kebab-case, unique, matching the manifest entry and the source file name. The renderer derives `docs/reference/<id>.md` and the source link from it. |
| `title` | Non-empty human name used in headings, tables, and links. |
| `summary` | One sentence, at most 240 characters, shown under the page title. |
| `chain` | Chain only. An exact `SupportedChain` value; every label is documented exactly once. |
| `target` | Alias only. The catalog id of a chain that defines exactly one format. |
| `formats` | Chain only. At least one. |
| `exports` | Unique names matching the module's runtime value exports exactly. Include at least one `validator` (chain and router entries) or at least one `alias` (token aliases), and at least one `batch`. Summaries are at most 240 characters. The first `validator` for a chain, or the first `alias` for a token alias, is the primary export used by the format example test. |
| `notVerified` | Includes the shared statements below. |
| `limitations` | Entry-level limitations. An empty array renders the standard fallback sentence. |
| `references` | At least one. Every URL must be absolute HTTPS and unique within the document. |
| `related` | Optional catalog ids rendered as links. The catalog test rejects an unknown id. |

For `kind: 'alias'` exports, `aliasOf` is required and must name a `validator` or `alias` export in the same entry or the target chain. A batch export is not a valid target. `aliasOf` is only valid on `kind: 'alias'`.

### Format fields

| Field | Rule |
| --- | --- |
| `id` | Lowercase kebab-case, unique within the entry. Not rendered; tests and failure messages use it. |
| `label` | Short heading under `## Formats`, for example `P2PKH` or `Bech32 v0`. |
| `resultType` | The exact value returned in `result.type` on success; must belong to the chain's address-type union. |
| `summary` | One sentence, at most 240 characters, under the format heading. |
| `encoding` | For example `Base58Check`, `Bech32`, `Bech32m`, `Hex`, `Base32`. |
| `checks` | At least one short phrase describing checks the format actually performs. Do not list checks that only the standard requires. |
| `checksum` | `'none'`, `'verified'`, or `'conditional'`. |
| `checksumNote` | Required when `checksum` is `'conditional'`; not allowed otherwise. Describe the exact condition. |
| `network` | `{scope, note?}`; see [Network scope](#network-scope). |
| `canonicalization` | `'preserved'`, `'lowercase'`, or `'evm-normalized'`. |
| `limitations` | Optional known gaps for this format. An empty array renders no format limitation line. |
| `examples.valid` | At least one executable address. The example test asserts `isValid: true` and `type === resultType`. |
| `examples.invalid` | At least one `{address, code}`. The example test asserts `isValid: false` and the exact code. |

### Network scope

`network.scope` describes one format, not the validator: a single validator can document formats in different scopes (TON does). Choose the scope that matches the addresses this format accepts.

| Scope | When to use it | Note |
| --- | --- | --- |
| `mainnet-only` | The format is accepted only for mainnet: Bitcoin and Litecoin, the TON mainnet user-friendly tags, and XRP X-Addresses. | Optional. State what the address encodes when it helps. |
| `testnet-only` | The format is accepted only for testnet forms: the TON testnet user-friendly tags. | Optional. |
| `mainnet-and-testnet` | One format accepts both and the address or tag distinguishes them. No current format uses this; TON models the two networks as separate formats because the result type differs. | Required. Explain what selects mainnet versus testnet. |
| `network-agnostic` | The address has no network field: EVM, Solana, TRON, Stellar, XRP classic, and TON raw. | Required. Name the chains that share the format and why validation cannot choose a network. |

State the network the address actually encodes. "Mainnet only" is accurate only for a format that selects mainnet; the EVM family, Solana, TRON, Stellar, XRP classic, and TON raw are `network-agnostic`.

### Checksum kind

| Kind | Meaning | Shared statement |
| --- | --- | --- |
| `none` | The format performs no checksum check. List the structural checks in `checks` and the gap in `limitations`. | Do not add `CHECKSUM_NOT_OWNERSHIP` for this format alone. |
| `verified` | The checksum is checked for every accepted input. | Add `CHECKSUM_NOT_OWNERSHIP` to the entry's `notVerified`. |
| `conditional` | The checksum is checked only when a condition holds. `checksumNote` is required. | Add `CHECKSUM_NOT_OWNERSHIP` to the entry's `notVerified`. |

EIP-55 is the only current conditional checksum. Use `'conditional'` only for a condition the code implements and tests; fix accidental skips instead.

### Canonical form

| Value | Meaning |
| --- | --- |
| `preserved` | Success `address` is the trimmed input, unchanged. |
| `lowercase` | The validator returns the lowercase form, for example Bech32 and Bech32m. |
| `evm-normalized` | The validator returns `0x` followed by lowercase hex. |

Check the source before choosing. If the code returns another form, change the code or extend the schema, renderer, and tests together; do not silently add a value.

### Shared statements

Import the shared constants from `docs/catalog/common.ts` instead of copying sentences:

- `COMMON_NOT_VERIFIED` is required on every chain, alias, and router document.
- `CHECKSUM_NOT_OWNERSHIP` is required when the entry's formats, or an alias target's formats, include a `verified` or `conditional` checksum. Add it once per entry, not once per format.
- `ALIAS_NOT_VERIFIED` is required on every token-alias document.
- `REPO_BLOB` builds source references for the `master` branch.

Validation compares exact string values. Import the constants; a retyped copy is not tied to the source.

### Examples

- Every format needs at least one valid and one invalid example; the catalog validator rejects an empty list.
- Valid examples must produce the declared `resultType`. Invalid examples must fail with the exact declared `code`; the test message names the entry, format, and address.
- Prefer an invalid example that exercises the rule the format documents. A prevalidation failure such as `EMPTY` or `TOO_LONG` does not prove checksum, length, or charset logic; cover those in the shipped tests.
- Copy vectors into the catalog as string literals. Do not import `tests/fixtures`; keep the audit trail self-contained. Keep shared vectors consistent with the fixtures when both change.
- The alias equality test also uses invalid examples; it compares the alias result with the target export result.

### References

- Use a primary source when one exists: BIPs, EIPs, or the chain's own documentation.
- Every URL must be absolute HTTPS and unique within the document. Reachability is not checked in CI, so do not add a URL you have not opened.
- When no external source documents the behavior, cite the implementation file through `REPO_BLOB`, for example `` `${REPO_BLOB}/src/any/routes.ts` ``.
- Do not invent a source. A wrong citation is worse than an implementation link.

### Aliases

There are two alias shapes:

- A same-file alias on a chain, such as `validateERC20`, `validateBEP20`, `validateMatic`, or `validateTRC20`. It delegates to the chain validator and is documented with `kind: 'alias'` and `aliasOf` in that chain's entry.
- A token-alias entry under `src/aliases/`, such as `usdt-trc20`. It delegates to a chain export and has its own catalog entry with `kind: 'token-alias'` and `target`.

Validation and tests enforce:

- An alias is allowed only when the target chain has exactly one format.
- `aliasOf` resolves to an export in the same entry or the target chain.
- Every token-alias document includes `COMMON_NOT_VERIFIED` and `ALIAS_NOT_VERIFIED`, plus `CHECKSUM_NOT_OWNERSHIP` when the target checks a checksum. A same-file alias uses its chain document's statements.
- The alias equality test runs the alias and its target export on every example of the target format and requires identical results.
- A token-alias page renders the target chain's formats and merges the target's references after its own; it never copies a separate format table.

### Router

- `src/any/routes.ts` is the only route table. Do not copy routes into the catalog.
- `docs/catalog/router.ts` holds the prose, exports, statements, examples, and one summary per route in `ROUTE_SUMMARIES`. The summary array is paired with `ROUTES` by index; a length mismatch fails the router renderer and the catalog test.
- Every `SupportedChain` must appear in the route table. `SupportedChain` lives in `src/any/types.ts`.
- The router `notVerified` includes `COMMON_NOT_VERIFIED`; it has no checksum of its own, so it does not include `CHECKSUM_NOT_OWNERSHIP`.
- Valid examples declare the exact `chains` array in route order. Invalid examples declare the exact failure `code`. The example test compares the full arrays, so route order changes are visible in the diff.
- Changing route order, membership, multi-match behavior, or first-failure precedence is a behavior change. Update [`docs/security-model.md`](security-model.md) when the guarantee text changes and call it out in the release notes. Update [`docs/versioning.md`](versioning.md) only when the compatibility policy changes.

### Error codes

- Add or rename a code in `src/constants.ts` first. `ValidationErrorCodes` declaration order is the public order.
- Add exactly one description per code to `docs/catalog/error-codes.ts`, in the same order. `scripts/docs/catalog.test.ts` asserts that the order equals `Object.keys(ValidationErrorCodes)`.
- The constants page and README error table are generated; do not edit them.
- Adding a code is compatible. Renaming or removing one is breaking; call it out in the release notes. Update [`docs/versioning.md`](versioning.md) only if the error-code policy changes.
- If a new code changes a documented guarantee or the shared input failures in [`docs/security-model.md`](security-model.md), update that page too.

## Generated files and commands

| Command | Purpose |
| --- | --- |
| `vp run docs:gen` | Regenerate `docs/reference/` and the three README tables. |
| `vp run docs:check` | Compare generated output with disk without writing. |
| `vp test scripts/docs` | Validate the catalog, render it, execute examples, check generator behavior, and check documentation links. |
| `vp test` | Includes the real-repository `generateDocs({check: true})` guard. |

Every generated file starts with:

```md
<!-- Generated by scripts/docs/generate.ts. Do not edit by hand. -->
```

- The generator owns `docs/reference/*.md` and the text between the three README marker pairs (`docs:chains`, `docs:aliases`, `docs:errors`).
- Only files carrying the generated marker are removed as stale. A hand-written file in `docs/reference` is a hard error; move it outside that directory.
- Output is deterministic: stable order, LF line endings, no timestamps, no package version, and no local paths.
- README markers must appear exactly once each, with no nesting, and each start marker must precede its end marker. README must use LF line endings.
- `docs:check` reports every stale, missing, or out-of-date generated file and every README drift in one message. A non-generated file in `docs/reference` is a separate hard error. `vp test` also runs the real-repository check, so a stale page fails the ordinary suite as well.
- A catalog validation error is reported before any write. The repository is left untouched.

## Done checklist

- Catalog updated for every changed fact.
- Executable valid and invalid examples added and passing.
- Public JSDoc updated, including the `@see` link and batch `@throws`.
- `vp run docs:gen` run and committed.
- `vp test scripts/docs` passes.
- `vp run docs:check` passes.
- No generated file hand-edited.
- `vp check --deny-warnings`, `vp test`, `vp run check:entries`, `vp run build`, and `vp run smoke` pass.
- Breaking changes called out; [`docs/security-model.md`](security-model.md) and [`docs/versioning.md`](versioning.md) updated when their policy changes.

## Review rubric

| Check | Pass condition |
| --- | --- |
| Behavior alignment | Every documented check, checksum, network, and canonical form matches `src` or is labeled a limitation. |
| Format coverage | Each format has `resultType`, `encoding`, `checks`, `network`, `canonicalization`, and at least one valid and one invalid example. |
| Network honesty | The scope matches what the address encodes; every `network-agnostic` and `mainnet-and-testnet` note explains the ambiguity. |
| Checksum honesty | `none`, `verified`, and `conditional` match the code; conditional notes state the condition; the checksum statement is present. |
| Canonical form | The example test's `address` assertion matches the selected form. |
| Example quality | Valid examples return the declared type; invalid examples return the exact code for the stated reason, not an unrelated prevalidation failure. |
| Aliases | Target is a single-format chain; `aliasOf` resolves; alias results equal the target export; token-alias statements are present. |
| Router | Routes cover every `SupportedChain`; summaries align; examples pin exact `chains` arrays and failure codes. |
| Error codes | One description per code, in declaration order; generated README and page agree. |
| References | Primary sources, HTTPS, unique per document, no invented URLs. |
| JSDoc | Short summary, `@param`, `@returns`, `@see` absolute page URL, `@throws` on batches, no `@remarks`, no duplicated format table. |
| Security and versioning | A changed guarantee is reflected in [`docs/security-model.md`](security-model.md); a breaking change is called out in the release notes and [`docs/versioning.md`](versioning.md) changes only when the policy changes. |
| Generated output | `vp run docs:gen` was run, generated files are committed with the catalog, and `vp run docs:check` passes. |

## Related

- [Security model](security-model.md)
- [Versioning policy](versioning.md)
- [Reference index](reference/index.md)
- [Documentation map](README.md)
- [Repository instructions](../AGENTS.md)

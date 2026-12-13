# Authoring guide

Use this for any change a reader of the generated reference can see: validator behavior, catalog facts, JSDoc, README tables, routes, error codes, or these policy pages. [`AGENTS.md`](../AGENTS.md) holds repository invariants, commands, and the finish gate; [`.github/CONTRIBUTING.md`](../.github/CONTRIBUTING.md) holds the pull-request flow.

Two content rules decide whether a sentence belongs:

- The catalog describes what the code does, not what a standard says it should do. Where they differ, document the behavior as a limitation.
- Every documented format has an executable example; every other fact has a primary source or a code reference. Review carries the rest; the generator cannot prove prose true.

## Change pipeline

1. Change shipped behavior and its tests first. A catalog entry that disagrees with `src` is wrong by definition.
2. Update the affected catalog entry in `docs/catalog/entries/`, plus `docs/catalog/router.ts` or `docs/catalog/error-codes.ts` when the change reaches them.
3. Update public JSDoc in `src`: a summary, `@param`, `@returns`, and the absolute `@see` page link on single-address exports; `@throws {TypeError}` on batches.
4. Run `vp run docs:gen`. It validates the catalog before writing, so a bad entry leaves the repository untouched.
5. Run `vp test scripts/docs`. It executes every example and checks export parity, chain-label coverage, JSDoc links, and generated-file freshness.
6. Review the generated diff; never hand-edit `docs/reference/*.md` or the text between the README `docs:*` markers. Commit the catalog and regenerated files together.
7. Re-read the affected fields against the code, then run the gate for your change type in [`AGENTS.md`](../AGENTS.md#before-you-finish).

Done when the docs commands in the [AGENTS gate](../AGENTS.md#before-you-finish) pass and the generated diff is committed.

## Recipes

### Fix a bug

1. Reproduce it with a failing test in the mirrored file under `tests/`.
2. Fix the code; keep prevalidation in `src/utils/prevalidate.ts` and reuse the shared codecs.
3. Update the catalog only when a documented fact changed: an accepted format, checksum or network behavior, an example, or an error code.
4. Run the [change pipeline](#change-pipeline) when a documented fact changed; otherwise run the source row of the [gate](../AGENTS.md#before-you-finish).

### Add a chain validator

1. Implement `src/chains/<id>.ts` with `createValidator` and `createBatchValidator`; export the address type, result type, `validate<Chain>`, and `validate<Chain>Batch`, with the JSDoc from the pipeline.
2. Register the entry in `scripts/entries.ts`, add it to the expected list in `scripts/entries.test.ts` and `scripts/smokePackage.mjs`, and re-export values and types from `src/index.ts` (one value clause and one `export type *` per entry). Keep `any` subpath-only.
3. Add a predicate to `src/utils/addressFormats.ts` (a superset of accepted formats), a route to `src/any/routes.ts`, a summary to `ROUTE_SUMMARIES` at the same index, and the chain label to `SupportedChain` in `src/any/types.ts`. Keep specific formats first and the broad Solana route last.
4. Add `tests/chains/<id>.test.ts`, predicate cases to `tests/utils/addressFormats.test.ts`, and cross-chain cases to `tests/any/any.test.ts`; follow the test rules in [`AGENTS.md`](../AGENTS.md#tests).
5. Add `docs/catalog/entries/<id>.ts` and register it in `docs/catalog/index.ts` in documentation order (Bitcoin first).
6. For each format, document the fields in the [catalog reference](#catalog-reference), at least one valid and one invalid example, primary-source references, the shared statements, and real limitations. Keep JSDoc and the catalog in agreement.
7. Update [`docs/security-model.md`](security-model.md) when the chain adds a network scope or checksum rule.
8. Run the [change pipeline](#change-pipeline).

### Change a validator or format

1. Change the implementation and its tests first.
2. Add or update the catalog format, then re-read the affected fields against the code: `checks`, `checksum`, `checksumNote`, `network`, `canonicalization`, and `limitations`.
3. Update examples when a vector or error code changes.
4. If predicate coverage changes, update `src/utils/addressFormats.ts` and the cross-chain tests; the predicate stays a superset of the validator's formats.
5. Run the pipeline. Update the [security model](security-model.md) when a network or checksum claim changes.

A new `result.type` is a public type change. Rejecting a previously valid address is breaking; accepting a new format is additive. See [Versioning](versioning.md).

### Add or change an alias

Same-file alias (`validateERC20`, `validateBEP20`, `validateMatic`, `validateTRC20`):

1. Export the wrapper and its batch from the chain file, and re-export both from `src/index.ts`.
2. Add `{kind: 'alias', aliasOf, summary}` and the batch export to that chain's catalog entry.
3. Run the [change pipeline](#change-pipeline).

Token alias (`usdt-erc20`, `usdt-bep20`, `usdt-trc20`):

1. Create `src/aliases/<id>.ts` that delegates to the target export and has the required JSDoc.
2. Register it in `scripts/entries.ts`, update `scripts/entries.test.ts` and `scripts/smokePackage.mjs`, and re-export it from `src/index.ts`.
3. Add a `kind: 'token-alias'` catalog entry with `target`, the alias and batch exports, the required statements, a limitation naming the network it covers when the token exists on several networks, and `related`; register it in `docs/catalog/index.ts`.
4. Run the [change pipeline](#change-pipeline).

Rules for both shapes live under [Aliases](#aliases).

### Add or change a route

1. Add or update the predicate in `src/utils/addressFormats.ts` and the route in `src/any/routes.ts`. Keep specific-first order and the broad Solana route last.
2. Add the summary to `ROUTE_SUMMARIES` at the same index.
3. Add router examples in `docs/catalog/router.ts`: one valid example per route with the exact `chains` array, and an invalid example for each documented failure path.
4. Update `src/any/types.ts` only for a new chain label; then add the chain's catalog entry.
5. Cover the predicate in `tests/utils/addressFormats.test.ts`, then run the pipeline and `vp test tests/any`.

Route order, route membership, multi-match behavior, and first-failure precedence are contract. Update the [security model](security-model.md) when the guarantee text changes and call the change out in the release notes.

### Add or change an error code

1. Add or rename the constant in `src/constants.ts`. Declaration order is the public order.
2. Add exactly one description in `docs/catalog/error-codes.ts` at the matching position, and update the expected map in `tests/contract/constants.test.ts`. The parity test fails on a missing, extra, or out-of-order description.
3. Run the pipeline. Update the [security model](security-model.md) when the code changes a documented guarantee or the shared input failures; call a rename or removal out in the release notes.

### Change documented text or JSDoc

- Catalog text: run the pipeline.
- Policy page: edit the page, then `vp check --deny-warnings` and `vp test`.
- JSDoc only: `vp test scripts/docs` and `vp check --deny-warnings`.

## Catalog reference

The catalog is build-time data under `docs/catalog`. No shipped module may mention it: `scripts/docs/catalog.test.ts` fails on any mention in `src`, and the only runtime import from `src` is the `ValidationErrorCodes` value. Use `defineChainDoc<AddressType>`, `defineAliasDoc`, `defineRouterDoc`, or `defineErrorCodes`; pass the imported address type to `defineChainDoc` so `resultType` is checked.

### Where a fact lives

| Fact | Source of truth | Checked by |
| --- | --- | --- |
| Format, checks, network, checksum, canonical form, examples | `docs/catalog/entries/*.ts` | Generated pages, `scripts/docs/examples.test.ts` |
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

### Entry fields

- `id` is lowercase kebab-case, unique, and matches the manifest entry and source file name; it derives the page path. `title` and `summary` are non-empty; the summary is one sentence of at most 240 characters.
- `chain` is an exact `SupportedChain` value, documented exactly once. A token alias uses `target` instead, naming a chain that defines exactly one format.
- `exports` names match the module's runtime value exports exactly. Include at least one `validator` (or one `alias` for a token alias) and one `batch`. The first validator, or first alias, is the primary export used by the format example test.
- `aliasOf` is required on `kind: 'alias'` and names a `validator` or `alias` in the same entry or the target chain; a batch is not a valid target. It is only valid on alias exports.
- `notVerified` and `limitations` follow [Shared statements](#shared-statements); `references` requires at least one absolute HTTPS URL and follows [References](#references); `related` lists known catalog ids.

### Format fields

- `resultType` must belong to the chain's address-type union. `defineChainDoc<string>` compiles but disables the check; `scripts/docs/typeChecks.ts` pins the guarantee with `@ts-expect-error`.
- `checks` lists only checks the code performs. Do not list checks that only the standard requires.
- `checksum` is `none`, `verified`, or `conditional`. `conditional` requires `checksumNote`, and `checksumNote` is not allowed otherwise. EIP-55 is the only current conditional case.
- `network` describes this format, not the validator; one validator can document formats in different scopes (TON does). See [Network scope](#network-scope).
- `canonicalization` is `preserved`, `lowercase`, or `evm-normalized`. Check the source before choosing; a new form means extending the schema, renderer, and tests together.
- `examples.valid` must return the declared `resultType` and canonical `address`; `examples.invalid` must fail with the exact code. At least one of each is required.
- `limitations` is optional; an empty array renders the standard fallback sentence.
- `id`, `label`, `summary`, and `encoding` are mechanical fields; follow the schema in `docs/catalog/types.ts`. Summaries are one sentence and at most 240 characters.

### Network scope

`network.scope` describes one format, not the validator. Choose the scope that matches the addresses the format accepts.

| Scope | When to use it | Note |
| --- | --- | --- |
| `mainnet-only` | The format is accepted only for mainnet: Bitcoin and Litecoin, the TON mainnet user-friendly tags, and XRP X-Addresses. | Optional. State what the address encodes when it helps. |
| `testnet-only` | The format is accepted only for testnet forms: the TON testnet user-friendly tags. | Optional. |
| `mainnet-and-testnet` | One format accepts both and the address or tag distinguishes them. TON models the two networks as separate formats because the result type differs. | Required. Explain what selects mainnet versus testnet. |
| `network-agnostic` | The address has no network field: EVM, Solana, TRON, Stellar, XRP classic, and TON raw. | Required. Name the chains that share the format and why validation cannot choose a network. |

State the network the address actually encodes. "Mainnet only" is accurate only for a format that selects mainnet; the EVM family, Solana, TRON, Stellar, XRP classic, and TON raw are `network-agnostic`.

### Checksum kind

| Kind | Meaning | Shared statement |
| --- | --- | --- |
| `none` | No checksum check. List the structural checks in `checks` and the gap in `limitations`. | The statement is required only if another format in the entry checks a checksum. |
| `verified` | The checksum is checked for every accepted input. | Add `CHECKSUM_NOT_OWNERSHIP` to the entry's `notVerified`. |
| `conditional` | The checksum is checked only when a condition holds; `checksumNote` is required. | Add `CHECKSUM_NOT_OWNERSHIP` to the entry's `notVerified`. |

Use `conditional` only for a condition the code implements and tests; fix accidental skips instead.

### Canonical form

| Value | Meaning |
| --- | --- |
| `preserved` | Success `address` is the trimmed input, unchanged. |
| `lowercase` | The validator returns the lowercase form, for example Bech32 and Bech32m. |
| `evm-normalized` | The validator returns `0x` followed by lowercase hex. |

### Shared statements

Import the shared constants from `docs/catalog/common.ts` instead of copying sentences:

- `COMMON_NOT_VERIFIED` is required on every chain, alias, and router document.
- `CHECKSUM_NOT_OWNERSHIP` is required when the entry's formats, or an alias target's formats, include a `verified` or `conditional` checksum. Add it once per entry, not once per format.
- `ALIAS_NOT_VERIFIED` is required on every token-alias document.
- `REPO_BLOB` builds source references for the `master` branch.

Validation compares exact string values. Import the constants; a retyped copy is not tied to the source.

### Examples

- Every format needs at least one valid and one invalid example; the catalog validator rejects an empty list.
- Valid examples must produce the declared `resultType` and canonical `address`. Invalid examples must fail with the exact declared `code`.
- Prefer an invalid example that exercises the rule the format documents. A prevalidation failure such as `EMPTY` or `TOO_LONG` does not prove checksum, length, or charset logic; cover those in the shipped tests.
- Copy vectors into the catalog as string literals. Do not import `tests/fixtures`; keep the audit trail self-contained. When a vector is also in a fixture, keep both copies identical.
- The alias equality test compares the alias and its target on every target-format example, valid and invalid.

### References

- Use a primary source when one exists: BIPs, EIPs, or the chain's own documentation.
- Every URL must be absolute HTTPS and unique within the document. Reachability is not checked in CI, so do not add a URL you have not opened.
- When no external source documents the behavior, cite the implementation through `REPO_BLOB`, for example `` `${REPO_BLOB}/src/any/routes.ts` ``.
- Do not invent a source. A wrong citation is worse than an implementation link.

### Aliases

There are two alias shapes: a same-file alias on a chain entry, and a token-alias entry under `src/aliases/` with its own catalog document.

- The target chain must have exactly one format; this keeps the documented success `type` unambiguous.
- `aliasOf` must resolve to a `validator` or `alias` in the same entry or the target chain. A batch export is not a valid target.
- The alias equality test runs the alias and its target on every example of the target format and requires identical results.
- A token-alias document includes `COMMON_NOT_VERIFIED` and `ALIAS_NOT_VERIFIED`, plus `CHECKSUM_NOT_OWNERSHIP` when the target checks a checksum. Add a limitation naming the network the alias covers when the token exists on several networks.
- A token-alias page renders the target's formats and merges the target's references after its own; it never copies a separate format table.

### Router

- `src/any/routes.ts` is the only route table. Do not copy routes into the catalog.
- `docs/catalog/router.ts` holds the prose, exports, statements, examples, and one summary per route in `ROUTE_SUMMARIES`. The array is paired with `ROUTES` by index; a length mismatch fails the router renderer and the catalog test.
- Every `SupportedChain` must appear in the route table. The router `notVerified` includes `COMMON_NOT_VERIFIED`; it has no checksum of its own, so it does not include `CHECKSUM_NOT_OWNERSHIP`.
- Valid examples declare the exact `chains` array in route order. Invalid examples declare the exact failure `code`. The example test compares full arrays, so route order changes are visible in the diff.
- Changing route order, membership, multi-match behavior, or first-failure precedence is a behavior change. Update the [security model](security-model.md) when the guarantee text changes and call it out in the release notes.

### Error codes

- Add or rename a code in `src/constants.ts` first. `ValidationErrorCodes` declaration order is the public order.
- Add exactly one description per code to `docs/catalog/error-codes.ts`, in the same order. `scripts/docs/catalog.test.ts` asserts that the order equals `Object.keys(ValidationErrorCodes)`.
- The constants page and README error table are generated; do not edit them.
- Adding a code is compatible. Renaming or removing one is breaking; call it out in the release notes. Update the [security model](security-model.md) when a documented guarantee or the shared input failures change.

## Generated files and commands

The generator owns `docs/reference/*.md` and the three README blocks (`docs:chains`, `docs:aliases`, `docs:errors`). Edit the catalog and run `vp run docs:gen`; `vp run docs:check` reports drift without writing, and `vp test` includes the real-repository freshness check. Ownership, marker, and stale-file rules live in the [documentation map](README.md#generated-files).

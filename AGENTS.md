# AGENTS.md

Instructions for coding agents working on `cryptovalid`.

## Start here

| Task | Read |
| --- | --- |
| Add or change a validator, format, alias, route, error code, JSDoc, or documented fact | [docs/authoring.md](docs/authoring.md) |
| Decide whether a change is compatible | [docs/versioning.md](docs/versioning.md) |
| State what validation does and does not prove | [docs/security-model.md](docs/security-model.md) |
| Open a pull request | [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) |
| Navigate the documentation system | [docs/README.md](docs/README.md) |
| Learn the public API | [README.md](README.md) |

## What this repo is

`cryptovalid` is a TypeScript-first address validation library: format and, where defined, checksum validation; one discriminated `ValidationResult`; ESM and CommonJS builds with types; Node.js 22.12+, browsers, workers, and edge runtimes.

The public API is documented in `README.md` and defined by `src/index.ts`. This file covers working on the repository.

## How a call flows

```text
validate<Chain>  input -> prevalidate -> chain callback -> ValidationResult
validateAny      input -> prevalidate -> predicates -> matching validators -> chains[]
```

Prevalidation is `src/utils/prevalidate.ts`, chain callbacks are `src/chains/*.ts`, predicates are `src/utils/addressFormats.ts`, and routes are `src/any/routes.ts`.

## Commands

Use `vp` for everything. `npm`, `pnpm`, `yarn`, and `bun` are not the interface here.

- `vp install` - install dependencies after pulling changes.
- `vp check` - format, lint, and type checks. Add `--fix` to autofix.
- `vp test` - run the full suite. `vp test tests/chains/btc.test.ts` runs one file; `vp test tests/chains` runs one domain.
- `vp run gen:exports` - regenerate `package.json` exports from `scripts/entries.ts`.
- `vp run check:entries` - audit `src/chains` and `src/aliases` against the entry manifest.
- `vp run build` - regenerate exports, pack `dist`, and verify built declarations.
- `vp run docs:gen` - regenerate `docs/reference` and the README tables from `docs/catalog`.
- `vp run docs:check` - verify generated documentation is current without writing.
- `vp run smoke` - smoke-test the built `dist` in ESM and CJS.
- `vp run smoke:package <tarball>` - smoke-test a packed tarball in a clean consumer. Run `vp run build && vp pm pack` first; `dist` is not committed.

Development and the main CI job use the Node.js version in `.node-version`. The published floor is `engines.node >=22.12.0`; do not raise it to the development floor without a major-version review.

Vite+ documentation is at `node_modules/vite-plus/docs` or [viteplus.dev](https://viteplus.dev/guide/).

`git commit` runs `vp staged`, which applies `vp check --fix` to staged files. Review `git status` after committing; the hook can rewrite what you staged. Commit subjects use Conventional Commits (`feat:`, `fix:`, `docs:`); release notes are generated from them by `cliff.toml`.

## Layout

```text
src/index.ts          root exports (every entry except `any`)
src/chains/*.ts       one public entry per chain
src/aliases/*.ts      token aliases
src/any/              validateAny router; subpath-only
src/utils/            codecs (base58, base58Check, bech32, base32, crc16), factories, prevalidation, predicates
src/constants.ts      stable error codes
scripts/entries.ts    entry manifest -> generated package.json exports
scripts/docs/         catalog validation, renderers, generator, tests
docs/catalog/*.ts     typed documentation catalog; never imported by src
docs/reference/*.md   generated reference pages; never edited
docs/*.md             policy pages and the documentation map
tests/                shipped-code tests, grouped by source domain
scripts/*.test.ts     repo-tooling tests beside their source
```

Test folders mirror the source: `tests/chains/`, `tests/any/`, `tests/utils/`, and `tests/contract/`; a new source domain gets a matching folder. Shared vectors live in `tests/fixtures/`.

## Invariants

1. **Entries.** `scripts/entries.ts` is the source of truth for build entries and `package.json` exports. Register every new public module there and run `vp run build`; CI fails on a stale exports diff. `src/index.ts` re-exports every entry except `any`, which is subpath-only; `scripts/entries.test.ts` pins parity.
2. **Entry-only directories.** `src/chains` and `src/aliases` hold one public module per registered entry. Helpers go in `src/utils` or a subdirectory; tests go under `tests/`; `index.ts` and `.d.ts` files live elsewhere. `vp run check:entries` audits both directions and CI runs it.
3. **Validator contract.** Every chain validator uses `createValidator`; every chain batch uses `createBatchValidator`; the router batch delegates to `batch`. The factory trims input, applies the shared prevalidation in `src/utils/prevalidate.ts` (string, non-empty, at most 256 characters, printable ASCII 32-126), attaches `original` (trimmed, or `''` for non-strings), and maps exceptions to `INTERNAL_ERROR`. Keep those checks in the one place; chain files do not repeat them. Chain callbacks reuse the shared codecs and map their errors (`mapBase58CheckError`, `mapBech32Error`) instead of reimplementing an encoding or checksum. Validators return failures for address strings rather than throwing. Failures use a `ValidationErrorCodes` member and a readable message; success `address` is canonical where the format defines one, otherwise `original`.
4. **Batches.** A non-array throws `TypeError`. Malformed items (`null`, an object without a string `address`, sparse holes) are read as `''` and fail with `EMPTY`. Results keep input order, `index`, and a string or number `id`.
5. **Router.** `validateAny` evaluates every matching route without short-circuiting; `chains` lists every acceptor in route order and `address` comes from the first success. Predicates in `src/utils/addressFormats.ts` accept a superset of their validator's formats. Order is specific-first, broad Solana last; when every matching route fails, the code is the first failure from the first matching route. Overlaps (the EVM family, `3...` P2SH) are expected. A format change updates its predicate and adds cross-chain tests.
6. **TypeScript project.** The root `tsconfig.json` is a file-less solution (`files: []`); keep it so. `tsconfig.lib.json` compiles shipped `src` without Node or DOM globals; `tsconfig.node.json` adds Node types for `tests/`, `scripts/`, `docs/catalog`, and `vite.config.ts`. The build reads the lib project; Vitest discovers `tests/**` and `scripts/**`.
7. **Checksums.** Base58Check, Bech32/Bech32m, EIP-55, and CRC16 code is security-critical: a change needs expanded reference vectors, a written argument that validation is not weakened, and maintainer review. Accepting a new format is compatible; rejecting a previously accepted address is breaking (minor before `1.0.0`, major after).
8. **Dependencies.** `@noble/hashes` is the only runtime dependency; add another only for a strong reason.
9. **`.github/`.** `Zizmor` fails on any `zizmor --persona=pedantic` finding: hash-pin every `uses:` with a `# vX.Y.Z` comment, name every job, comment every permission except `contents: read`, keep `persist-credentials: false` unless the job pushes, and pass `${{ ... }}` to `run:` through `env:`.

## Tests

Shipped-code tests live under `tests/`, mirrored by source; repo-tooling tests stay beside their source under `scripts/`. Never put tests under `src/`.

- Mirror the source filename: `src/utils/base32.ts` -> `tests/utils/base32.test.ts`, `src/chains/btc.ts` -> `tests/chains/btc.test.ts`.
- Group by source domain, not unit versus integration. Add an environment folder only when a real second runtime needs it.
- A new validator needs positive cases, negative cases (length, charset, checksum, and wrong network where the format encodes one), and edge cases (empty, whitespace, maximum length, leading zeros).
- Batch behavior belongs in `tests/utils/batch.test.ts`; the router in `tests/any/any.test.ts`; result aliases and both no-`original` outcome branches in `tests/contract/types.test.ts`.
- Put a vector in `tests/fixtures/` when more than one suite uses it. Keep checksum reference vectors local and explicit for auditability.
- Assert `result.code` and `result.message` on failure, not an `error` string. Assert `original` only where it documents trimming, case preservation, the factory-owned contract, or null input.

## Docs

`docs/catalog` is the source of truth for `docs/reference` and the three README tables. Edit the catalog, run `vp run docs:gen`, and commit the regenerated files; `vp run docs:check` and `vp test` fail on drift. No file under `src` may mention `docs/catalog`; `scripts/docs/catalog.test.ts` fails on a match, including a comment.

Every validator, alias, and batch export needs a JSDoc block: a one-sentence summary, `@param`, and `@returns`. Single-address exports also need an absolute `@see` link to the entry's page; batches need `@throws {TypeError}`. `scripts/docs/links.test.ts` fails a missing block, a missing or wrong `@see`, and a batch block without `@throws`; the rest is review.

`README.md` is user-facing: keep it accurate, free of internal implementation detail, and update it when the public API changes. Bundle-size and performance claims must say how they were measured and be re-measured when dependencies change.

## CI and release

CI (`test.yml`) runs `vp check --deny-warnings`, `vp run check:entries`, `vp run docs:check`, `vp test`, `vp run build`, the generated-exports diff, `vp run smoke`, and a packed-package consumer smoke. A compatibility job then installs that tarball on Node.js 22.12, 24, and 26. CI also verifies the lockfile is unchanged. `setup-vp` already runs `vp install`; do not add a second install step.

`.github/workflows/zizmor.yml` lints `.github/` in `pedantic` mode. Install zizmor from PyPI or a release binary, then run `zizmor --persona=pedantic .`.

Do not bump versions or publish manually. Run the `Release` workflow on `master`, choose `patch`/`minor`/`major`, and merge the release PR; the merge triggers the publish job. Re-run the failed job if publishing fails. Details live in `.github/workflows/release.yml`.

## Before you finish

| Change | Run |
| --- | --- |
| Docs, JSDoc, policy, or catalog text | `vp check --deny-warnings`, `vp test`; after catalog or generated-text edits, `vp run docs:gen` then `vp run docs:check` |
| Source, tests, manifest, exports, or build config | `vp check --deny-warnings`, `vp test`, `vp run check:entries`, `vp run build`, `vp run smoke` |
| Checksum or security claim | The source gate, plus expanded vectors and a written argument in the PR |

Done when every command for the change type passes, generated outputs are committed, and `git status` shows only intended files.

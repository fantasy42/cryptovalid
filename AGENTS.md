# AGENTS.md

Instructions for coding agents working on `cryptovalid`.

## Start here

| Task | Read |
| --- | --- |
| Add or change a validator, format, alias, route, error code, JSDoc, or documented fact | [docs/authoring.md](docs/authoring.md) |
| Decide whether a change is compatible | [docs/versioning.md](docs/versioning.md) |
| State what validation does and does not prove | [docs/security-model.md](docs/security-model.md) |
| Open a pull request | [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) |
| Learn the public API | [README.md](README.md) |

## What this repo is

`cryptovalid` is a TypeScript-first address validation library. It validates formats and checksums where applicable, exports a discriminated `ValidationResult`, ships ESM and CommonJS builds with types, and runs in Node.js 22.12+, browsers, workers, and edge runtimes.

The public API is documented in `README.md` and defined by `src/index.ts`; this file covers how to work on the repository, not what the API contains.

## Commands

Use `vp` for everything. Do not use `npm`, `pnpm`, `yarn`, or `bun` directly.

- `vp install` - install dependencies after pulling changes.
- `vp check` - Oxlint, Oxfmt, and type checks. Add `--fix` to autofix.
- `vp test` - run the full suite. `vp test tests/chains/btc.test.ts` runs one file; `vp test tests/chains` runs one domain.
- `vp run build` - regenerate exports, pack `dist`, and verify built declarations.
- `vp run check:entries` - audit `src/chains` and `src/aliases` against the entry manifest.
- `vp run docs:gen` - regenerate `docs/reference` and the README tables from `docs/catalog`.
- `vp run docs:check` - verify generated documentation is current without writing.
- `vp run smoke` - smoke-test the built `dist` in ESM and CJS.
- `vp run smoke:package <tarball>` - smoke-test a packed tarball in a clean consumer. Run `vp run build && vp pm pack` first; `dist` is not committed.

Development and the main CI job use the Node.js version pinned in `.node-version`. The published floor is `engines.node >=22.12.0`, tested against the packed tarball by the `Compatibility` jobs in `.github/workflows/test.yml`. Do not raise the runtime floor to the development floor without a major-version review.

Vite+ documentation is available at `node_modules/vite-plus/docs` or [viteplus.dev](https://viteplus.dev/guide/).

## Layout

```text
src/index.ts          root exports (every public entry except `any`)
src/chains/*.ts       one public entry per chain
src/aliases/*.ts      token aliases
src/any/              validateAny router; subpath-only
src/utils/            codecs, validator factories, prevalidation, address format predicates
src/constants.ts      stable error codes
scripts/entries.ts    entry manifest -> generated package.json exports
docs/catalog/*.ts     typed documentation catalog; never imported by src
docs/reference/*.md   generated reference pages; do not edit by hand
docs/*.md             security model, versioning policy, authoring guide, docs map
scripts/docs/         catalog validation, renderers, generator, examples, links, and their tests
tests/                shipped-code tests, grouped by source domain
  any/                validateAny router behavior and route configuration
  chains/             one test file per chain
  contract/           public result types, error codes, export contracts
  utils/              codecs, validator factories, prevalidation, predicates
scripts/*.test.ts     repo-tooling tests, kept beside their source
```

## Invariants

1. `scripts/entries.ts` is the source of truth for build entries and generated `exports`. Edit the manifest and run `vp run build`; never hand-edit `package.json` exports. CI checks the generated diff.
2. `src/chains` and `src/aliases` are entry-only. Every public top-level `.ts` file there must be registered in the manifest; `index.ts` and `.d.ts` files are rejected. Keep tests and helper modules out of these directories; put shipped-code tests under `tests/` and chain helpers in `src/utils` or a subdirectory.
3. `src/index.ts` must re-export every public entry except `any`, which is subpath-only. `scripts/entries.test.ts` enforces parity.
4. Every chain validator uses `createValidator`; every chain batch validator uses `createBatchValidator`. The router batch delegates to the shared `batch` helper. Shared input checks live in `src/utils/prevalidate.ts`: string, trimmed, non-empty, at most 256 characters, printable ASCII 32-126. Do not duplicate them.
5. `createValidator` owns `original`: the trimmed input for a string and `''` otherwise. The factory attaches and overrides it; `ValidationOutcome` disallows `original`, so validators cannot set it. Failures use `ValidationErrorCodes` and a human-readable `message`; `code` is stable, `message` is not. Chain validators and batch variants return the trimmed `original`. On success, `address` is the validator's canonical form where one exists; otherwise it equals `original`.
6. Chain validators must not throw on malformed address input; `createValidator` catches exceptions and maps them to `INTERNAL_ERROR`. Batch functions expect an array of `BatchItem` values and throw `TypeError` for non-arrays. Malformed batch items are treated as empty strings and fail with `EMPTY`.
7. `validateAny` evaluates every route whose predicate matches; it does not short-circuit, so an address can be valid on multiple chains. Route predicates live in `src/utils/addressFormats.ts`; each must accept every format its validator accepts (a superset is fine). Routes are ordered specific-first: narrow prefix/length formats before broad shapes, with Solana last. Prefix-only routes (notably Bitcoin and Litecoin Base58) can overlap broad Base58 shapes; if every matching route fails, `validateAny` reports the first failure from the first matching route. Overlaps are expected; do not merge routes solely to avoid them. `evaluateRoutes` maps unexpected predicate or validator throws to `INTERNAL_ERROR`; `validateAny.address` is the first successful validator's address in route order. When adding or changing a format, update the predicate and add cross-chain tests.
8. The root `tsconfig.json` is a file-less solution (`files: []`) with shared compiler options. Do not populate `files` or add `include`. `tsconfig.lib.json` covers shipped source with no Node or DOM globals and excludes tests as a guard; `tsconfig.node.json` adds Node types for `tests/`, `scripts/`, `docs/catalog`, and `vite.config.ts`. Vitest discovery in `vite.config.ts` covers `tests/**` and `scripts/**`. The build uses `tsconfig.lib.json`.
9. Checksum code (Base58Check, Bech32, EIP-55, CRC16) is security-critical. Changes require expanded reference vectors, an explanation of why validation is not weakened, and maintainer review. Adding an address type is compatible; rejecting previously valid addresses requires a breaking-change release (minor before `1.0.0`, major after).
10. Do not add runtime dependencies casually. The only current runtime dependency is `@noble/hashes`.
11. `.github/` must stay clean under `zizmor --persona=pedantic` (the `Zizmor` workflow fails on any finding): hash-pin every `uses:` with a `# vX.Y.Z` comment, name every job, comment every permission except `contents: read`, keep `persist-credentials: false` unless the job pushes, and pass `${{ ... }}` to `run:` through `env:`.

## Tests

Shipped-code tests live under `tests/`, grouped by source domain: `tests/chains/`, `tests/any/`, `tests/utils/`, and `tests/contract/`. Token alias tests go in `tests/aliases/` when needed. Repo-tooling tests stay beside their source under `scripts/`.

- Never put tests under `src/`; Vitest discovers only `tests/**` and `scripts/**`.
- Group by source domain; do not split unit from integration. Add an environment folder only when a real second runtime requires it. Mirror source filenames: `src/utils/base32.ts` -> `tests/utils/base32.test.ts`, `src/chains/btc.ts` -> `tests/chains/btc.test.ts`.
- Batch behavior is covered by the generic `tests/utils/batch.test.ts`. The router has `tests/any/any.test.ts`; all public result aliases (single-item and batch) and both no-`original` outcome branches are pinned in `tests/contract/types.test.ts`.
- Shared address vectors belong in `tests/fixtures/` when a vector is used by more than one suite. Keep checksum reference vectors local and explicit for auditability.
- New validators need positive cases, negative cases (length, charset, checksum, wrong network), and edge cases (empty, whitespace, maximum length, leading zeros).
- Assert `result.code` and `result.message` on failure, not an `error` string. Assert `original` only where it documents trimming, case preservation, the factory-owned contract, or null input.
- Aim for 95% line coverage on validator and utility logic. Coverage is a target, not an enforced gate today.

## CI and release

CI runs `vp check --deny-warnings`, `vp test`, `vp run docs:check`, `vp run build`, `vp run smoke`, and a packed-package consumer smoke. `setup-vp` already runs `vp install`; do not add a second install step.

`.github/workflows/zizmor.yml` lints `.github/` with [zizmor](https://docs.zizmor.sh/) in `pedantic` mode and fails on any finding. It uses annotations rather than SARIF because SARIF always exits `0`. Install zizmor from PyPI or a release binary, then run `zizmor --persona=pedantic .`.

Do not bump versions or publish manually. Run the `Release` workflow on `master`, choose `patch`/`minor`/`major`, and merge the release PR. The merge triggers the publish job; re-run the failed job if publishing fails. Details live in `.github/workflows/release.yml`.

## Docs

`docs/catalog` is the source of truth for `docs/reference` and the README tables. Edit the catalog, never the generated pages or the text between the README `docs:*` markers; `vp run docs:check` fails on drift. No file under `src` may import `docs/catalog`. Keep public JSDoc accurate with its `@see` page link.

`README.md` is user-facing: keep it accurate and free of internal implementation detail, and update it when the public API changes. Bundle-size and performance claims must say how they were measured and should be re-measured when dependencies change.

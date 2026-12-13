# Versioning and documentation policy

How `cryptovalid` versions behavior and documentation: the package, public exports, error codes, router behavior, and committed reference pages.

## Semantic versioning

Releases follow Semantic Versioning.

- Before `1.0.0`, a breaking change bumps the minor version; a patch does not break documented behavior.
- From `1.0.0`, a breaking change bumps the major version.
- A new chain validator, format, alias, error code, or compatible result field is additive for direct-validator callers and ships in a minor release.
- Accepting an additional address format is compatible. Rejecting an address a previous release accepted is breaking.
- Changing a success `type` value, the canonical `address` form, or the shape of a result is breaking.

## Public contract

The public surface is the chain validators and their batch variants, token aliases, `validateAny` and `validateAnyBatch` on the `any` subpath, the result types, and the stable error codes.

- `ValidationResult<T>` is a discriminated union; narrow on `isValid`.
- `original` is the trimmed input for a string and `''` for a non-string.
- `code` is stable; `message` is human-readable and may change between releases.
- Subpath entries are part of the contract. Removing or renaming one is breaking.

### Error codes

- `code` names are stable. Switch on `code`; do not parse `message`.
- Adding a code is compatible. Renaming or removing one is breaking.
- The [error-code reference](reference/constants.md) lists the current names.

### Router

Route order, multi-match behavior, and failure precedence are documented behavior, not implementation detail. [Router semantics](security-model.md#router-semantics) is the normative description.

A change that alters which chains accept an address, the order of `chains`, or the failure code for a given input is breaking for callers that branch on the result. Call it out in the release notes.

## Documentation and releases

- `docs/reference/` is committed, so every release tag contains the pages for that release.
- Cross-links between pages, including generated Source links, are relative, so a page opened at a tag stays inside that tag. External references are absolute; generated repository references use `master`.
- README documentation links target `master` so they resolve on npm; JSDoc `@see` links also target `master`. For the version you installed, replace `master` with the matching `v<version>` tag.
- The installed `.d.ts` is the in-editor reference: it carries the summary and `@see` link; the tag's page carries the full contract.
- Generated pages contain no package version, timestamp, or local path, so a page changes only when the documented content changes.

## Changelog

GitHub Releases are the changelog, generated from `cliff.toml`; the repository keeps no `CHANGELOG.md`. Release notes are where breaking changes, error-code changes, and router behavior changes are called out.

## Deprecation

Mark a deprecated public symbol with `@deprecated`, the replacement, and the version that introduced the deprecation. Remove it according to the versioning rules above; do not silently change its behavior first.

## Version metadata in the catalog

The catalog records no `since`, status, or deprecation fields; tagged reference pages are the version record.

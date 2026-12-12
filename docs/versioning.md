# Versioning and documentation policy

This page records how `cryptovalid` versions behavior and documentation. It applies to the package, its public exports, error codes, router behavior, and the committed reference pages.

## Semantic versioning

Releases follow Semantic Versioning.

- Until `1.0.0`, a breaking change bumps the minor version; patch releases do not break documented behavior.
- From `1.0.0`, a breaking change bumps the major version.
- Adding a chain validator, format, alias, error code, or compatible result field is additive for direct-validator callers and ships in a minor release.
- Accepting an additional address format is compatible. Rejecting an address that a previous release accepted is breaking.
- Changing a success `type` value, the canonical `address` form, or the shape of a result is a behavior change and is treated as breaking.

## Public contract

The public surface is the chain validators and their batch variants, token aliases, `validateAny` and `validateAnyBatch` on the `any` subpath, the result types, and the stable error codes.

- `ValidationResult<T>` is a discriminated union; narrow on `isValid`.
- `original` is the trimmed input for a string and `''` for a non-string.
- `code` is stable; `message` is human-readable and may change between releases.
- Subpath entries are part of the contract. Removing or renaming one is breaking.

### Error codes

- `code` names are stable. Switch on `code`; do not parse `message`.
- Adding a code is compatible. Renaming or removing a code is breaking.
- The [error-code reference](reference/constants.md) lists the current names.

### Router

Route order, multi-match behavior, and failure precedence are documented behavior, not implementation detail. [Router semantics](security-model.md#router-semantics) is the normative description.

A change that alters which chains accept an address, the order of `chains`, or the failure code for a given input is breaking for callers that branch on the result. Call it out in the release notes.

## Documentation and releases

- Reference pages under `docs/reference/` are committed, so every release tag contains the pages for that release. The documentation system starts with the release that introduces it; earlier releases document only the README, the JSDoc in the published declarations, and GitHub release notes.
- Cross-links between documentation pages, including the generated Source links, are relative, so a page opened at a tag stays inside that tag. External references are absolute; generated repository references use `master`.
- README documentation links and JSDoc `@see` links target `master` so they resolve on npm. For the version you installed, replace `master` with the matching `v<version>` tag.
- From the release that ships this documentation system, the shipped `.d.ts` is the in-editor reference: the installed declaration gives the summary and `@see` link, and the tag's page gives the full contract.
- Generated pages contain no package version, timestamp, or local path, so a page changes only when the documented content changes.

## Changelog

GitHub Releases are the changelog. The release workflow generates them from `cliff.toml`; this repository does not keep a committed `CHANGELOG.md`.

Release notes are where breaking changes, error-code changes, and router behavior changes are called out.

## Deprecation

Mark a deprecated public symbol with `@deprecated`, the replacement, and the version that introduced the deprecation. Remove it according to the versioning rules above; do not silently change its behavior first.

## Version metadata in the catalog

The catalog does not record `since`, status, or deprecation fields. Tagged reference pages are the version record; guessed dates would be worse than no dates. These fields can be added later without changing the page structure.

## Related

- [Security model](security-model.md)
- [Reference index](reference/index.md)
- [Documentation map](README.md)
- [Authoring guide](authoring.md)

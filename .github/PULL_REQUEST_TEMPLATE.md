## Summary

<!-- What changed and why. Link related issues. -->

## Testing

<!-- Commands run and edge cases covered. -->

## Documentation

Complete this section when validator behavior, formats, aliases, routes, error
codes, or public JSDoc changed. Otherwise write "Not applicable".

- [ ] Updated `docs/catalog` for every changed format, check, network, checksum,
      example, or export.
- [ ] Added or updated executable valid and invalid examples with the expected
      error code.
- [ ] Updated public JSDoc, including the `@see` reference link and `@throws` on
      batch helpers.
- [ ] Ran `vp run docs:gen` and committed the regenerated `docs/reference` pages
      and README tables.
- [ ] Ran `vp run docs:check`.
- [ ] Did not hand-edit any generated file.

## Checklist

- [ ] `vp check --deny-warnings` passes.
- [ ] `vp test` passes.
- [ ] Added or updated tests for behavior changes.
- [ ] Updated `README.md` prose if the public API changed.
- [ ] No runtime dependency, public export, or entry changed unintentionally.

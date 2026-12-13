## Summary

<!-- What changed and why. Link related issues. -->

## Testing

<!-- Commands run, edge cases covered, and the gate you used from AGENTS.md#before-you-finish. -->

## Documentation

Complete this section when validator behavior, formats, aliases, routes, error codes, or public JSDoc changed. Otherwise write "Not applicable".

- [ ] Updated `docs/catalog` for every changed fact; added valid and invalid examples for each changed format.
- [ ] Updated public JSDoc, including the `@see` link on single-address exports and `@throws` on batch helpers.
- [ ] Ran `vp run docs:gen`, committed the regenerated files, and `vp run docs:check` passes.

## Checklist

- [ ] The gate in [AGENTS.md](../AGENTS.md#before-you-finish) passes for this change type.
- [ ] Added or updated tests for behavior changes.
- [ ] Updated `README.md` prose if the public API changed.
- [ ] No runtime dependency, public export, or entry changed unintentionally.

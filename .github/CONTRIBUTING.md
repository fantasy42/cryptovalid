# Contributing to cryptovalid

Thanks for improving `cryptovalid`. Read the public API in [README](../README.md), repository invariants and commands in [AGENTS.md](../AGENTS.md), and the change procedure in [docs/authoring.md](../docs/authoring.md).

## Setup

This project uses Vite+ (`vp`), which wraps installation, checks, tests, and packaging. Use `vp` for every task; `npm`, `pnpm`, `yarn`, and `bun` are not the interface.

1. Fork the repository and clone your fork.
2. Pull changes and run `vp install`.

The main CI job uses the Node.js version in `.node-version`; the published library supports Node.js 22.12+.

## Make a change

- Anything a reader of the generated reference can see goes through the [authoring guide](../docs/authoring.md): validator behavior, catalog facts, JSDoc, README tables, routes, and error codes.
- Add or update tests for every new or changed validator; the test rules are in [AGENTS.md](../AGENTS.md#tests).
- Run the gate for your change type in [AGENTS.md](../AGENTS.md#before-you-finish) before opening the PR.
- Edit sources and regenerate; never hand-edit `package.json` exports or files under `docs/reference`.
- Update `README.md` prose if the public API changed; the supported-chains, token-alias, and error-code tables are generated.

## Workflow security

The `Zizmor` workflow fails on any finding. After editing anything under `.github/`, install zizmor from PyPI or a release binary and run `zizmor --persona=pedantic .`. The enforced rules are summarized in [AGENTS.md](../AGENTS.md#invariants).

## Pull request

1. Create a branch for your change.
2. Commit with clear messages and push to your fork.
3. Open a pull request against the main repository and address review feedback.

## Issues and security

Search the issue tracker before opening an issue. Include a clear title, reproduction steps, and your environment. Report vulnerabilities through [SECURITY.md](SECURITY.md), not a public issue.

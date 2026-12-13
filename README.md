<div align="center">

# cryptovalid

**Format and checksum validation for Bitcoin, Ethereum, Solana, and other major chains — one synchronous, type-safe API.**

[![npm version](https://img.shields.io/npm/v/cryptovalid.svg?style=flat-square)](https://www.npmjs.com/package/cryptovalid)
[![Test](https://github.com/fantasy42/cryptovalid/actions/workflows/test.yml/badge.svg)](https://github.com/fantasy42/cryptovalid/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](https://github.com/fantasy42/cryptovalid/blob/master/LICENSE)
[![Node.js](https://img.shields.io/node/v/cryptovalid.svg?style=flat-square)](https://nodejs.org)

[Quick start](#quick-start) · [Supported chains](#supported-chains) · [Batch](#batch-validation) · [Router](#universal-validation) · [Errors](#error-codes) · [API](#api-and-imports) · [Documentation](#documentation) · [Security](#security)

</div>

**Stop bad addresses before funds move.** `cryptovalid` checks the shape of an address and, where the chain defines one, its checksum. Every validator returns a typed result instead of throwing, and the library works offline and ships as tree-shakeable modules.

## Features

- **Checksums where the format defines one.** Base58Check, Bech32/Bech32m, EIP-55 for mixed-case EVM input, and CRC16 are verified, catching typos that a shape-only regex would miss.
- **One result shape across chains.** Every chain validator returns the same `isValid` result and stable error codes, so the same integration code works everywhere.
- **Batch built in.** Validate arrays of strings or `{address, id}` objects; each result keeps its index, optional id, and trimmed input.
- **Typed and small.** Discriminated unions, per-chain imports, ESM + CommonJS with declarations, and one direct runtime dependency (`@noble/hashes`).
- **Runs anywhere.** Node.js 22.12+, browsers, workers, and edge runtimes. Synchronous, with no network or filesystem access.

The test suite has over 1,000 tests, including valid and invalid reference addresses for every documented format.

## Installation

```bash
npm install cryptovalid
```

Requires Node.js 22.12+; browsers, workers, and edge runtimes use the ESM build. When importing a chain path such as `cryptovalid/btc`, set TypeScript `moduleResolution` to `node16`, `nodenext`, or `bundler`. The legacy `node10` resolver cannot see those types.

## Quick start

```ts
import {validateBTC} from 'cryptovalid';

const result = validateBTC('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');

if (result.isValid) {
  console.log(result.type);     // 'Bech32'
  console.log(result.address);  // canonical address
  console.log(result.original); // trimmed input
} else {
  console.error(result.code, result.message);
}
```

A checksum typo comes back as a failure value:

```ts
validateBTC('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5');
// {
//   isValid: false,
//   code: 'INVALID_CHECKSUM',
//   original: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5'
// }
```

The result also carries a human-readable `message` for display; it may change between releases, so branch on `code`.

> [!NOTE]
> Validators trim surrounding whitespace and return malformed-address failures as values; they do not throw on address strings. Batch helpers throw `TypeError` when the argument is not an array.

## How results work

Every chain validator returns `ValidationResult<T>`, a discriminated union:

| Field | Success | Failure | Meaning |
| --- | --- | --- | --- |
| `isValid` | `true` | `false` | Discriminant for narrowing |
| `type` | detected type | — | For example `'Bech32'`, `'Ethereum'`, or `'Classic'` |
| `address` | canonical address | — | Lowercase for Bech32 and EVM; otherwise the trimmed input |
| `code` | — | error code | Stable and safe to switch on |
| `message` | — | explanation | Human-readable; may change between releases |
| `original` | trimmed input | trimmed input | `''` for non-string input |

Before any format checks, every validator rejects non-strings (`NULL_OR_UNDEFINED`), blank input (`EMPTY`), input over 256 characters (`TOO_LONG`), and anything outside printable ASCII 32–126 (`INVALID_CHARACTERS`).

On success, `address` is the validator's canonical form where one exists: lowercase for Bitcoin and Litecoin SegWit, and `0x` plus lowercase hex for EVM. Otherwise it equals `original`. Each chain path exports its own result alias, such as `BTCValidationResult`; batch results add `index` and an optional `id`. The router returns `AnyValidationResult`, which adds `chains` and keeps the same `isValid` and `original` fields, plus the same failure `code` and `message`.

## Supported chains

Every chain has its own validator, a batch version, and a reference page. The table summarizes formats, network scope, and checksum coverage; follow a chain's link for checks, canonical form, examples, and limitations.

<!-- docs:chains:start -->
| Chain | Validators | Formats | Network | Checksum |
| --- | --- | --- | --- | --- |
| [Bitcoin](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/btc.md) | `validateBTC` | P2PKH, P2SH, Bech32 v0, Bech32m v1+ | Mainnet only | Verified |
| [Ethereum](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/eth.md) | `validateETH`, `validateERC20` | EVM hex | Network-agnostic | Conditional |
| [BNB Smart Chain](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/bnb.md) | `validateBNB`, `validateBEP20` | EVM hex | Network-agnostic | Conditional |
| [Polygon](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/polygon.md) | `validatePolygon`, `validateMatic` | EVM hex | Network-agnostic | Conditional |
| [Solana](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/sol.md) | `validateSOL` | Base58 32-byte key | Network-agnostic | None |
| [TRON](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/trx.md) | `validateTRX`, `validateTRC20` | Base58Check T-address | Network-agnostic | Verified |
| [Litecoin](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/ltc.md) | `validateLTC` | P2PKH, P2SH, Bech32 v0, Bech32m v1+ | Mainnet only | Verified |
| [XRP](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/xrp.md) | `validateXRP` | Classic address, X-Address (mainnet) | Varies by format | Verified |
| [Stellar](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/xlm.md) | `validateXLM` | Standard account, Muxed account | Network-agnostic | Verified |
| [TON](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/ton.md) | `validateTON` | Raw, User-friendly bounceable, User-friendly non-bounceable, Testnet bounceable, Testnet non-bounceable | Varies by format | Varies by format |
<!-- docs:chains:end -->

Formats, network scope, and checksum rules vary by chain. Each page documents them, and the [security model](https://github.com/fantasy42/cryptovalid/blob/master/docs/security-model.md) states what validation does and does not prove.

### Token aliases

<!-- docs:aliases:start -->
| Alias | Base chain | Success `type` |
| --- | --- | --- |
| `validateERC20`, `validateUSDTERC20` | Ethereum | `Ethereum` |
| `validateBEP20`, `validateUSDTBEP20` | BNB | `BNB` |
| `validateMatic` | Polygon | `Polygon` |
| `validateTRC20`, `validateUSDTTRC20` | TRON | `TRON` |
<!-- docs:aliases:end -->

Each alias has a `<name>Batch` version and validates the underlying chain address, not a specific token contract.

## Batch validation

Every validator has a batch version. Items can be plain strings or `{address, id}` objects:

```ts
import {validateETHBatch} from 'cryptovalid/eth';

const results = validateETHBatch([
  '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
  '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046',
  {address: '0x1234', id: 'payout-3'},
]);

for (const result of results) {
  if (result.isValid) {
    console.log(result.index, result.id, result.type);
  } else {
    console.log(result.index, result.id, result.code);
  }
}
```

The first item is valid, the second fails with `INVALID_CHECKSUM`, and the third fails with `INVALID_LENGTH` while keeping `id: 'payout-3'`.

- `BatchItem` is `string | {address: string; id?: string | number}`.
- Each result adds `index` and, when supplied, `id`.
- Malformed items — for example `null` or an object without a string `address` — fail with `EMPTY`. A non-array argument throws `TypeError`; malformed items never throw.

> [!NOTE]
> Batch processing is synchronous and visits every item. Chunk very large batches in latency-sensitive server code.

## Universal validation

`validateAny` checks every format that could match and reports all chains that accept the address. It lives on its own import path, `cryptovalid/any`, so single-chain imports do not pull in every validator.

```ts
import {validateAny} from 'cryptovalid/any';

const result = validateAny('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045');

if (result.isValid) {
  console.log(result.chains);   // ['Ethereum', 'BNB', 'Polygon']
  console.log(result.address);  // normalized by the first successful validator
  console.log(result.original); // trimmed input
} else {
  console.error(result.code);   // 'UNSUPPORTED_TYPE' when no format matches
}
```

- **Every match is checked.** The router does not stop at the first success; `chains` lists every accepting chain in a stable order.
- **Overlaps are expected.** A valid address can match several chains, so treat `chains` as the full answer.
- **Failures.** If no supported format matches, `code` is `UNSUPPORTED_TYPE`; if formats match but every validator fails, `code` is the first failure from the first matching route.
- **Batch.** `validateAnyBatch` works the same way as every other batch helper.

> [!TIP]
> If you already know the chain, use its validator: it is more direct and smaller than the router, and it returns the chain-specific result type.

## Error codes

Every failure has a stable, machine-readable `code` and a human-readable `message`. Switch on `code`; do not parse `message`.

<!-- docs:errors:start -->
| Code | Meaning |
| --- | --- |
| `NULL_OR_UNDEFINED` | Input was `null`, `undefined`, or not a string. |
| `EMPTY` | The address was empty or contained only whitespace. |
| `TOO_LONG` | The address exceeds the 256-character input limit. |
| `INVALID_CHARACTERS` | The address contains control characters or characters outside printable ASCII. |
| `INVALID_FORMAT` | The address violates a format rule not covered by a more specific code. |
| `INVALID_PREFIX` | The address is missing the prefix required by the format or network. |
| `INVALID_LENGTH` | The address length does not match the expected format. |
| `INVALID_CHECKSUM` | A checksum verification failed, such as Base58Check, Bech32, EIP-55, or CRC16. |
| `INVALID_VERSION` | A version byte or witness version is invalid or unsupported. |
| `INVALID_ENCODING` | The underlying encoding could not be decoded. |
| `MIXED_CASE` | The address mixes cases where the format requires a single case. |
| `UNSUPPORTED_TYPE` | The address uses a format, type, or network this validator does not support. |
| `INTERNAL_ERROR` | An unexpected internal error interrupted validation. |
<!-- docs:errors:end -->

Import the codes from `cryptovalid/constants` when you want the smallest import:

```ts
import {validateETH} from 'cryptovalid/eth';
import {ValidationErrorCodes} from 'cryptovalid/constants';

const result = validateETH(address);

if (!result.isValid) {
  switch (result.code) {
    case ValidationErrorCodes.INVALID_CHECKSUM:
      showChecksumError(result.message);
      break;
    case ValidationErrorCodes.INVALID_PREFIX:
      showPrefixError(result.message);
      break;
    default:
      showGenericError(result.message);
  }
}
```

`ValidationErrorCodes` and the `ValidationErrorCode` type are also exported from `cryptovalid`.

## API and imports

| Import | Exports |
| --- | --- |
| `cryptovalid` | All chain validators and batch variants, token aliases, result types, `ValidationErrorCodes`, `ValidationErrorCode` |
| `cryptovalid/btc`, `/eth`, `/bnb`, `/polygon`, `/sol`, `/trx`, `/ltc`, `/xrp`, `/xlm`, `/ton` | That chain's validators, batch variants, address types, and result types |
| `cryptovalid/usdt-erc20`, `/usdt-bep20`, `/usdt-trc20` | USDT aliases, batch variants, and types |
| `cryptovalid/any` | `validateAny`, `validateAnyBatch`, `AnyValidationResult`, `AnyBatchValidationResult`, `SupportedChain` |
| `cryptovalid/constants` | `ValidationErrorCodes`, `ValidationErrorCode` |

Each chain path exports its address and result types — for example, `BitcoinAddressType` and `BTCValidationResult` from `cryptovalid/btc`. `SupportedChain` lists the chain names the router can return; `chains` is typed as `string[]`.

`ValidationResult<T>` is the single-item union, `BatchValidationResult<T>` adds `index` and optional `id`, and `BatchItem` is the batch input union. The main `cryptovalid` import also exports `ValidationSuccess<T>`, `ValidationFailure`, and `BatchResult<R>`.

### ESM and CommonJS

ESM (`import`) is recommended for browsers, workers, edge runtimes, and modern Node; CommonJS (`require`) works on Node.js 22.12+. The package is side-effect-free, so bundlers drop unused validators even when you import from `cryptovalid`.

## Documentation

The reference documents every chain, token alias, the router, and the error codes, with formats, checks, network scope, canonical form, limitations, and examples; start at the [reference index](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/index.md). The [security model](https://github.com/fantasy42/cryptovalid/blob/master/docs/security-model.md) states what validation does not prove, the [versioning policy](https://github.com/fantasy42/cryptovalid/blob/master/docs/versioning.md) records compatibility rules, and the [documentation map](https://github.com/fantasy42/cryptovalid/blob/master/docs/README.md) lists every guide.

For the version you installed, replace `master` with the matching `v<version>` tag in these URLs.

## Bundle size and performance

Per-import gzip sizes measured with esbuild 0.27.0 (`--bundle --minify --format=esm --platform=neutral`, gzip level 9, dependencies included), rounded to keep the figures stable:

| Import | Gzipped |
| --- | --- |
| Single chain (e.g. `cryptovalid/btc`) | under 7 kB |
| `cryptovalid/constants` | under 0.3 kB |
| `cryptovalid/any` | about 12 kB |
| `cryptovalid` | about 12 kB |

Exact sizes depend on your bundler. The root and router entries both include every chain validator, so both are about 12 kB; import a chain path such as `cryptovalid/btc` when size matters, and import the router only when you need its cross-chain result.

Validation is synchronous and offline: no network, filesystem, or async work. Batch helpers validate each item once, so cost scales linearly; chunk very large batches in latency-sensitive server code.

## Security

> [!WARNING]
> Format and checksum validation is not ownership verification. A valid address can still be the wrong recipient or an address-poisoning lookalike.

- The library is offline: it does not verify ownership, on-chain existence or activity, or that an address belongs to a specific person or contract.
- Checksum coverage depends on the chain; each reference page documents its own.
- For high-value transfers, verify the full address through a second channel and compare more than the first and last characters.
- The library does not handle private keys or seed phrases.

The [security model](https://github.com/fantasy42/cryptovalid/blob/master/docs/security-model.md) explains these limits in detail. If you discover a vulnerability, follow the [Security Policy](https://github.com/fantasy42/cryptovalid/blob/master/.github/SECURITY.md) instead of opening a public issue.

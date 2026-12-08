<div align="center">

# cryptovalid

**Format and checksum validation for Bitcoin, Ethereum, Solana, and seven more chains — in one synchronous, type-safe API.**

[![npm version](https://img.shields.io/npm/v/cryptovalid.svg?style=flat-square)](https://www.npmjs.com/package/cryptovalid)
[![Test](https://github.com/fantasy42/cryptovalid/actions/workflows/test.yml/badge.svg)](https://github.com/fantasy42/cryptovalid/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](https://github.com/fantasy42/cryptovalid/blob/master/LICENSE)
[![Node.js](https://img.shields.io/node/v/cryptovalid.svg?style=flat-square)](https://nodejs.org)

[Quick start](#quick-start) · [Supported chains](#supported-chains) · [Batch](#batch-validation) · [Router](#universal-validation) · [Errors](#error-codes) · [API](#api-and-entry-points) · [Documentation](#documentation) · [Security](#security)

</div>

**Stop bad addresses before funds move.** `cryptovalid` checks the shape of an address and, where the chain defines one, its checksum. Every validator returns a typed result instead of throwing, and the library works offline and ships as tree-shakeable entry points.

- **Checksums where the format defines one.** Base58Check, Bech32/Bech32m, and CRC16 are verified, and EIP-55 is verified for mixed-case EVM input. This catches typos that a shape-only regex would miss.
- **Ten chains, one contract.** Bitcoin, Ethereum, BNB, Polygon, Solana, TRON, Litecoin, XRP, Stellar, and TON all return the same `isValid` result and stable error codes.
- **Batch built in.** Validate arrays of strings or `{address, id}` objects; every result keeps its index, optional id, and trimmed input.
- **Typed and small.** Discriminated unions, per-chain entry points, ESM + CommonJS + declarations, and a single direct runtime dependency.
- **Runs anywhere.** Node.js 22.12+, browsers, workers, and edge runtimes. Synchronous, with no network or filesystem access.

Backed by a test suite of 700+ tests covering validators, the router, codecs, and the public result types.

## Installation

```bash
npm install cryptovalid
```

Works with npm, pnpm, yarn, and bun. ESM and CommonJS builds include TypeScript declarations.

## Requirements

- Node.js 22.12 or newer.
- Modern browsers, Web Workers, and edge runtimes via the ESM build.
- TypeScript `moduleResolution` set to `node16`, `nodenext`, or `bundler` (with a compatible `module` setting) when importing subpaths. The legacy `node10` resolver cannot see subpath types.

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
//   message: 'Invalid Bech32/Bech32m checksum or encoding',
//   original: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5'
// }
```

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

Prevalidation runs before any chain-specific logic:

- A non-string input returns `NULL_OR_UNDEFINED`; a blank string returns `EMPTY`.
- Inputs longer than 256 characters return `TOO_LONG`.
- Inputs outside printable ASCII (codes 32–126) return `INVALID_CHARACTERS`.

On success, `address` is the validator's canonical form where one exists — lowercase for Bitcoin/Litecoin Bech32 and `0x` plus lowercase hex for EVM — otherwise it equals `original`. Per-chain entries export specialized aliases such as `BTCValidationResult` and `ETHValidationResult`; batch results add `index` and an optional `id`. The router uses its own `AnyValidationResult`, which adds a `chains` array on success and keeps the same `isValid` and `original` fields, plus the same failure `code` and `message`.

## Supported chains

Every chain validator has a batch variant named `<validator>Batch` (`validateBTCBatch`, `validateETHBatch`, and so on). Network scope is noted below where a validator enforces one.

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

Successful results use these `type` values: `P2PKH`, `P2SH`, `Bech32`, or `Bech32m` for Bitcoin and Litecoin; `Ethereum`, `BNB`, or `Polygon` for EVM chains; `Solana`; `TRON`; `Classic` or `X-Address-Mainnet` for XRP; `Standard` or `Muxed` for Stellar; and `Raw` or a `UserFriendly-*` value (mainnet or testnet, bounceable or non-bounceable) for TON.

> [!IMPORTANT]
> Bitcoin and Litecoin accept mainnet addresses only. Bitcoin testnet/signet/regtest (`tb1…`, `bcrt1…`) and Litecoin testnet addresses fail with `UNSUPPORTED_TYPE`. TON accepts both mainnet and testnet user-friendly addresses; XRP X-addresses are mainnet-only.

> [!NOTE]
> Ethereum, BNB, and Polygon share one address format. Their validators verify the EVM shape and, for mixed-case input, the EIP-55 checksum, but cannot determine the network, so a valid EVM address is valid on all three.

> [!NOTE]
> EIP-55 is enforced only for mixed-case EVM input. All-lowercase and all-uppercase addresses are accepted and normalized to lowercase; they carry no checksum protection.

> [!NOTE]
> A `3…` P2SH address can be valid on both Bitcoin and Litecoin because the chains share the P2SH version byte.

### Token aliases

<!-- docs:aliases:start -->
| Alias | Base chain | Success `type` |
| --- | --- | --- |
| `validateERC20`, `validateUSDTERC20` | Ethereum | `Ethereum` |
| `validateBEP20`, `validateUSDTBEP20` | BNB | `BNB` |
| `validateMatic` | Polygon | `Polygon` |
| `validateTRC20`, `validateUSDTTRC20` | TRON | `TRON` |
<!-- docs:aliases:end -->

Each alias has a `<name>Batch` counterpart. Aliases validate the underlying chain address, not a specific token contract.

## Batch validation

Every single validator has a batch counterpart. Items can be plain strings or `{address, id}` objects:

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

In this example the first item is valid, the second fails with `INVALID_CHECKSUM`, and the third fails with `INVALID_LENGTH` while keeping `id: 'payout-3'`.

- `BatchItem` is `string | {address: string; id?: string | number}`.
- Each result adds `index` (its position in the input) and `id` when one was supplied.
- Malformed items — `null`, or an object without a string `address` — are treated as empty strings and fail with `EMPTY`.
- A non-array argument throws `TypeError`; malformed items do not throw.
- `original` is always the trimmed input.

> [!NOTE]
> Batch processing is synchronous and visits every item. Chunk very large batches in latency-sensitive server code.

## Universal validation

`validateAny` evaluates every matching chain validator and reports all chains that accept the address. It lives on its own entry point and is not re-exported from the root, so single-chain imports do not pull in all ten validators.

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

- **Every match is evaluated.** The router does not short-circuit; `chains` lists every accepting chain in deterministic route order.
- **Overlaps are expected.** EVM addresses match Ethereum, BNB, and Polygon; a `3…` P2SH address matches both Bitcoin and Litecoin.
- **Failures.** If no route matches, `code` is `UNSUPPORTED_TYPE`. If routes match but every validator fails, `code` is the first failure in route order, such as `INVALID_CHECKSUM`.
- **Batch.** `validateAnyBatch` follows the same `{address, id}`, `index`, and trimmed `original` contract as every other batch helper.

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

Import the codes from the dedicated subpath to keep chain-only consumers from pulling in the root entry:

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

The same constants are re-exported from `cryptovalid`, along with the `ValidationErrorCode` union type.

## API and entry points

| Import | Exports |
| --- | --- |
| `cryptovalid` | All chain validators and batch variants, token aliases, result types, `ValidationErrorCodes`, `ValidationErrorCode` |
| `cryptovalid/btc`, `/eth`, `/bnb`, `/polygon`, `/sol`, `/trx`, `/ltc`, `/xrp`, `/xlm`, `/ton` | That chain's validators, batch variants, address types, and result types |
| `cryptovalid/usdt-erc20`, `/usdt-bep20`, `/usdt-trc20` | USDT aliases, batch variants, and types |
| `cryptovalid/any` | `validateAny`, `validateAnyBatch`, `AnyValidationResult`, `AnyBatchValidationResult`, `SupportedChain` |
| `cryptovalid/constants` | `ValidationErrorCodes`, `ValidationErrorCode` |

Each chain entry exports its address-type and result-type aliases; for example, `BitcoinAddressType` and `BTCValidationResult` come from `cryptovalid/btc`. `SupportedChain` names the ten chain labels the router can return; the `chains` field itself is typed as `string[]` for source compatibility.

### Module formats

ESM is recommended for browsers, workers, edge runtimes, and modern Node:

```ts
import {validateBTC} from 'cryptovalid/btc';
```

CommonJS works on Node.js 22.12+:

```js
const {validateBTC} = require('cryptovalid/btc');
```

The package is marked side-effect-free, so bundlers can drop unused validators even when you import from the root entry.

### Result types

Narrow on `isValid` to make the success and failure branches type-safe:

```ts
import type {BTCValidationResult} from 'cryptovalid/btc';

function describe(result: BTCValidationResult): string {
  return result.isValid
    ? `${result.type}: ${result.address}`
    : `${result.code}: ${result.message}`;
}
```

`ValidationResult<T>` is the single-item union and `BatchValidationResult<T>` adds `index` and optional `id`. `BatchItem` is the batch input union. The root entry also exports `ValidationSuccess<T>`, `ValidationFailure`, and `BatchResult<R>` if you build your own result helpers.

## Bundle size and performance

Per-entry gzip sizes measured with esbuild 0.27.0 (`--bundle --minify --format=esm --platform=neutral`, gzip level 9, dependencies included):

| Entry | Gzipped |
| --- | --- |
| Single-chain entry | ~1.6–6.1 kB |
| `cryptovalid/constants` | ~0.24 kB |
| `cryptovalid/any` | ~11.2 kB |
| `cryptovalid` (root) | ~10.9 kB |

Exact sizes depend on your bundler. Import a chain subpath when size matters; import the router only when you need it.

Validation is synchronous and offline: no network, filesystem, or async work. Batch helpers validate each item once, so cost scales linearly with input size. Because the work is CPU-bound, chunk very large batches in latency-sensitive server code.

## Documentation

The generated reference documents every validator, format, checksum, network scope, and limitation:

- [Reference index](https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/index.md)
- [Security model](https://github.com/fantasy42/cryptovalid/blob/master/docs/security-model.md) — what validation does and does not prove.
- [Versioning and documentation policy](https://github.com/fantasy42/cryptovalid/blob/master/docs/versioning.md)
- [Documentation map](https://github.com/fantasy42/cryptovalid/blob/master/docs/README.md)

For the version you installed, replace `master` with the matching `v<version>` tag in documentation URLs, for example `https://github.com/fantasy42/cryptovalid/blob/v0.7.0/docs/reference/btc.md`.

## Security

> [!WARNING]
> Format and checksum validation is not ownership verification. A valid address can still be the wrong recipient or an address-poisoning lookalike.

- This library is offline. It does not check whether an address exists, has on-chain activity, or belongs to a specific person or contract.
- Solana has no address checksum. A typo that still decodes to 32 bytes will pass validation.
- EIP-55 is enforced only for mixed-case EVM input; all-lowercase and all-uppercase forms skip the checksum.
- For high-value transfers, verify the full address through a second channel and compare more than the first and last characters.
- The library does not handle private keys or seed phrases.

If you discover a security vulnerability, follow the [Security Policy](.github/SECURITY.md) instead of opening a public issue.

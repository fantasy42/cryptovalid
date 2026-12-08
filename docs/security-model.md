# Security model

Format and checksum validation answers one narrow question: does this string
look like a well-formed address for the format the validator recognizes? It does
not answer who controls the address, whether it exists, or whether it is the
right destination for a transfer.

This page is the normative statement of those guarantees for every chain
validator, batch helper, token alias, and the router. The generated
[reference](reference/index.md) describes per-format behavior; this page states
the limits that apply everywhere.

## What validation proves

After the shared input checks pass, a validator returns `isValid: true` only
when the input matches one of the formats documented for that entry.

- The string uses the documented alphabet, prefix, length, and payload shape.
- Where the format defines a checksum, it is verified: Base58Check, Bech32,
  Bech32m, EIP-55 for mixed-case EVM input, CRC16-XModem, and the TON CRC16
  variant.
- The success result reports a documented `type` (or the router's `chains`), a
  canonical `address` where one exists, and the trimmed `original`.
- A malformed address fails with a stable `code`; validators do not throw for
  address strings.

These are encoding checks, not authorization checks.

## What validation does not prove

- Ownership or control of the address. A valid address can belong to anyone,
  including an attacker.
- That the address exists on-chain or has any activity.
- That the address belongs to the intended recipient or entity.
- That the address is intended for the network the validator recognizes.
- The token contract, balance, allowance, or transfer eligibility of a token
  alias.
- Destination tag, memo, muxed ID, or X-Address tag and sequence semantics.
- That a Solana key is on the Ed25519 curve. PDAs and off-curve keys pass.
- The account state or workchain semantics of a TON address.
- That an address has no lookalike or poisoning relationship with another
  address.

## Network scope

An address can be well-formed without encoding the network a user intends. A
validator can enforce only what the address encodes.

| Entry | Scope | What the address encodes |
| --- | --- | --- |
| [Bitcoin](reference/btc.md) | Mainnet only | Base58 version bytes and the `bc` HRP select mainnet; testnet, signet, and regtest forms are rejected. |
| [Litecoin](reference/ltc.md) | Mainnet only | The `L`/`M`/`3` version bytes and the `ltc` HRP select mainnet; testnet forms are rejected. A `3...` P2SH address also matches Bitcoin. |
| [Ethereum](reference/eth.md), [BNB Smart Chain](reference/bnb.md), [Polygon](reference/polygon.md) | Network-agnostic | No network field. The same 20-byte value is valid on every EVM-compatible chain. |
| [Solana](reference/sol.md) | Network-agnostic | No network field. The same 32-byte key format is used on mainnet and its test clusters. |
| [TRON](reference/trx.md) | Network-agnostic | Version byte `0x41` is shared by mainnet, Shasta, and Nile. |
| [XRP](reference/xrp.md) | Classic: network-agnostic; X-Address: mainnet form only | Classic `r...` addresses are shared across XRP Ledger networks. X-Addresses accept only version bytes `0x05 0x44`; testnet X-Addresses (`0x04 0x93`, `T...`) are rejected. The prefix is a labelling convention, not a ledger restriction. |
| [Stellar](reference/xlm.md) | Network-agnostic | Mainnet and testnet use the same `G...` and `M...` formats. |
| [TON](reference/ton.md) | Raw: network-agnostic; user-friendly: mainnet-only or testnet-only per format | Raw addresses have no network field. Each user-friendly format carries a mainnet/testnet flag that the validator checks. |

## Checksum coverage

A checksum is an encoding integrity check. It catches many accidental typos,
but it is not a signature and does not authenticate an address.

| Entry | Checksum | Caveat |
| --- | --- | --- |
| Bitcoin | Base58Check; Bech32/Bech32m | Verified for every documented format. |
| Litecoin | Base58Check; Bech32/Bech32m | Verified, but the 90-character cap is not enforced (only the shared 256-character input cap applies) and the Bech32m v1+ witness-program length is not range-checked. |
| Ethereum, BNB Smart Chain, Polygon | EIP-55, conditional | Verified only when the 40 hex characters mix upper and lower case. All-lowercase and all-uppercase input is accepted without checksum verification. |
| Solana | None | No checksum and no on-curve check. |
| TRON | Base58Check | Verified. |
| XRP | Base58Check | Verified for classic and X-Address formats. |
| Stellar | CRC16-XModem | Verified. |
| TON | Raw: none; user-friendly: CRC16-CCITT | User-friendly formats also check the serialization tag. Raw addresses are structural only. |
| USDT aliases | Inherited from the target chain | `usdt-erc20`, `usdt-bep20`, and `usdt-trc20` add no checksum of their own. |

## Shared input rules

Every entry applies the same prevalidation before chain-specific checks:

| Input | Failure code |
| --- | --- |
| Not a string (`null`, `undefined`, number, object) | `NULL_OR_UNDEFINED` |
| Empty or whitespace-only after trimming | `EMPTY` |
| More than 256 characters after trimming | `TOO_LONG` |
| Any character in the trimmed input outside printable ASCII (codes 32-126) | `INVALID_CHARACTERS` |

- Input is trimmed before validation. On success and failure, `original` is the
  trimmed input; non-string input has `original: ''`.
- Passing prevalidation does not prove the format. A string can pass the shared
  checks and still fail every chain-specific rule.
- Validators return failures as values. Batch helpers throw `TypeError` for a
  non-array; malformed batch items (`null`, an object without a string
  `address`, sparse holes) are treated as empty strings and fail with `EMPTY`.
- An unexpected exception inside a validator or route predicate maps to
  `INTERNAL_ERROR`. Treat that as a rejection and report the input.

## Token aliases

Aliases such as `validateERC20`, `validateBEP20`, `validateMatic`,
`validateTRC20`, and the three USDT wrappers run the target chain validator.
They do not add format checks.

- An alias verifies the same address format and checksum rules as its base
  chain.
- An alias does not verify the token contract, balance, allowance, or transfer
  eligibility.
- USDT exists on several networks. Use the alias for the network you intend
  ([Ethereum](reference/usdt-erc20.md), [BNB Smart Chain](reference/usdt-bep20.md),
  or [TRON](reference/usdt-trc20.md)) and verify the contract address
  separately.

## Router semantics

`validateAny` evaluates every route whose predicate matches; it does not stop
at the first success. See [Universal validation](reference/any.md) for the route
table.

- On success, `chains` lists every accepting chain in route order. The field is
  typed `string[]`; values are chain names, but the type is not
  `SupportedChain[]`.
- `address` is the first successful validator's canonical address in route
  order.
- If no route matches, `code` is `UNSUPPORTED_TYPE`.
- If routes match but every validator fails, `code` is the first failure from
  the first matching route, not a "most specific" failure in general.
- A predicate or validator exception maps to `INTERNAL_ERROR`.
- Overlaps are expected: an EVM address matches Ethereum, BNB Smart Chain, and
  Polygon; a `3...` P2SH address matches Bitcoin and Litecoin.
- The broad Solana route is last so its failure does not mask a more specific
  route. A broad route can still match an address intended for another chain.

## Address poisoning and safe transfers

Address poisoning is an attack in which an attacker sends a small or zero-value
transfer from an address that resembles one the victim has used. The lookalike
then appears in the victim's transaction history. A checksum can be valid on
both addresses, so validation cannot detect the relationship.

- Verify the complete address through an independent channel: a hardware
  wallet display, a signed message, an invoice, or a maintained address book.
- Compare the entire string, not just the first and last characters.
- Confirm the network and, for token transfers, the token contract address.
- Send a small test transfer before a large one when the destination is new.
- Do not copy addresses from transaction history or chat. Treat every pasted
  address as untrusted.
- After trimming, non-ASCII input is rejected, which blocks many homoglyph and
  zero-width tricks. ASCII lookalikes and copied addresses remain a risk.

## Reporting a vulnerability

Follow the repository [security policy](../.github/SECURITY.md). Do not open a
public issue for a suspected vulnerability. Include a description, reproduction
steps, affected versions, and any relevant logs.

## Related

- [Reference index](reference/index.md)
- [Versioning and documentation policy](versioning.md)
- [Documentation map](README.md)

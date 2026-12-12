import type {LitecoinAddressType} from '../../../src/chains/ltc.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const ltc = defineChainDoc<LitecoinAddressType>({
  kind: 'chain',
  id: 'ltc',
  title: 'Litecoin',
  summary:
    'Validates Litecoin mainnet legacy Base58Check and native SegWit addresses.',
  chain: 'Litecoin',
  formats: [
    {
      id: 'p2pkh',
      label: 'P2PKH',
      resultType: 'P2PKH',
      summary: 'Legacy pay-to-public-key-hash address with a 20-byte hash.',
      encoding: 'Base58Check',
      checks: [
        'prefix `L`',
        'Base58Check checksum',
        'version byte `0x30`',
        '20-byte payload',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['LaMZFeV1XdQ6yo8AzdrUHPrgKyfFmMG53b'],
        invalid: [
          {
            address: 'LbgJgM5YnLzP6M5Wq5V6yYZLqVq5V6yYZLqF',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'p2sh',
      label: 'P2SH',
      resultType: 'P2SH',
      summary: 'Pay-to-script-hash address with a 20-byte script hash.',
      encoding: 'Base58Check',
      checks: [
        'prefix `M` or `3`',
        'Base58Check checksum',
        'version byte `0x32` or `0x05`',
        '20-byte payload',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: [
          'MT2UaUAzwxhaP6WbqkVThnQ5Shn2zYZEh6',
          '3LpLGam2zqr9abEhjsW7t99g81Bavt3wY7',
        ],
        invalid: [
          {
            address: 'MT2UaUAzwxhaP6WbqkVThnQ5Shn2zYZEh7',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'bech32-v0',
      label: 'Bech32 v0',
      resultType: 'Bech32',
      summary:
        'Native SegWit version 0 address with a 20- or 32-byte witness program.',
      encoding: 'Bech32',
      checks: [
        '`ltc` HRP',
        'Bech32 checksum',
        'witness version 0',
        '20- or 32-byte witness program',
        'maximum 90 characters',
        'mixed case rejected',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'lowercase',
      examples: {
        valid: ['ltc1qv43gel3n5hktls3tl0rpz3qrt98t0pavgaec9w'],
        invalid: [
          {
            // One-character typo of the valid example above: every character is
            // in the Bech32 alphabet, so only the checksum verification fails.
            address: 'ltc1qv43gel3n5hktls3tl0rpz3qrt98t0pavgaec9x',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'bech32m-v1',
      label: 'Bech32m v1+',
      resultType: 'Bech32m',
      summary: 'Native SegWit version 1-16 address.',
      encoding: 'Bech32m',
      checks: [
        '`ltc` HRP',
        'Bech32m checksum',
        'witness version 1-16',
        '2-40 byte witness program',
        'maximum 90 characters',
        'mixed case rejected',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'lowercase',
      examples: {
        valid: [
          'ltc1px9hnhzeryfrdq8srwtxj40phw8scg29euc726hg28xy96frk089q3d3t5f',
        ],
        invalid: [
          {
            address:
              'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhc79vu',
            code: ValidationErrorCodes.INVALID_ENCODING,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateLTC',
      kind: 'validator',
      summary: 'Validates one Litecoin mainnet address and returns its type.',
    },
    {
      name: 'validateLTCBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'A `3...` P2SH address is also valid on Bitcoin because both chains use version byte `0x05`.',
    'MWEB stealth addresses (`ltcmweb1...`, and testnet `tmweb1...`) are not supported and return `UNSUPPORTED_TYPE`.',
    'Base58 inputs are matched by leading character before decoding: only `L...`, `M...`, and `3...` strings reach the version and length checks, so a Base58Check string with a Litecoin mainnet version byte that does not begin with one of those characters is reported as `UNSUPPORTED_TYPE` rather than `INVALID_LENGTH`.',
  ],
  references: [
    {title: 'Litecoin', url: 'https://litecoin.org/'},
    {
      title: 'Litecoin Core chain parameters',
      url: 'https://github.com/litecoin-project/litecoin/blob/master/src/chainparams.cpp',
    },
    {
      title: 'Litecoin Core key I/O',
      url: 'https://github.com/litecoin-project/litecoin/blob/master/src/key_io.cpp',
    },
    {
      title: 'BIP173',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki',
    },
    {
      title: 'BIP350',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki',
    },
  ],
});

import type {BitcoinAddressType} from '../../../src/chains/btc.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const btc = defineChainDoc<BitcoinAddressType>({
  kind: 'chain',
  id: 'btc',
  title: 'Bitcoin',
  summary:
    'Validates Bitcoin mainnet legacy Base58Check and native SegWit addresses.',
  chain: 'Bitcoin',
  formats: [
    {
      id: 'p2pkh',
      label: 'P2PKH',
      resultType: 'P2PKH',
      summary: 'Legacy pay-to-public-key-hash address with a 20-byte hash.',
      encoding: 'Base58Check',
      checks: [
        'prefix `1`',
        'Base58Check checksum',
        'version byte `0x00`',
        '20-byte payload',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa'],
        invalid: [
          {
            address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb',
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
        'prefix `3`',
        'Base58Check checksum',
        'version byte `0x05`',
        '20-byte payload',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy'],
        invalid: [
          {
            address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLz',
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
        '`bc` HRP',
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
        valid: ['bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4'],
        invalid: [
          {
            address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'bech32m-v1',
      label: 'Bech32m v1+',
      resultType: 'Bech32m',
      summary: 'Native SegWit version 1-16 address, including Taproot.',
      encoding: 'Bech32m',
      checks: [
        '`bc` HRP',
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
          'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0',
        ],
        invalid: [
          {
            address:
              'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd',
            code: ValidationErrorCodes.INVALID_ENCODING,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateBTC',
      kind: 'validator',
      summary: 'Validates one Bitcoin mainnet address and returns its type.',
    },
    {
      name: 'validateBTCBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'SegWit results report `Bech32` or `Bech32m`; they do not distinguish P2WPKH, P2WSH, P2TR, or P2A.',
    'Base58 inputs are matched by leading character before decoding: only `1...` and `3...` strings reach the version and length checks, so a Base58Check string with version byte `0x05` that does not begin `3` is reported as `UNSUPPORTED_TYPE` rather than `INVALID_LENGTH`.',
  ],
  references: [
    {
      title: 'BIP173',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki',
    },
    {
      title: 'BIP350',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0350.mediawiki',
    },
    {
      title: 'BIP141',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki',
    },
    {
      title: 'Base58Check encoding',
      url: 'https://en.bitcoin.it/wiki/Base58Check_encoding',
    },
  ],
});

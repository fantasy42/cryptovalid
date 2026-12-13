import type {StellarAddressType} from '../../../src/chains/xlm.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const xlm = defineChainDoc<StellarAddressType>({
  kind: 'chain',
  id: 'xlm',
  title: 'Stellar',
  summary: 'Validates Stellar standard and muxed account addresses.',
  chain: 'Stellar',
  formats: [
    {
      id: 'standard',
      label: 'Standard account',
      resultType: 'Standard',
      summary: 'Standard `G...` account with a 32-byte Ed25519 public key.',
      encoding: 'Base32',
      checks: [
        'prefix `G`',
        '56 characters',
        'Base32 encoding',
        'version byte `0x30`',
        '32-byte Ed25519 key',
        'CRC16-XModem checksum',
      ],
      checksum: 'verified',
      network: {
        scope: 'network-agnostic',
        note: 'Mainnet and testnet use the same `G...` format; the address does not encode a network.',
      },
      canonicalization: 'preserved',
      examples: {
        valid: ['GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B'],
        invalid: [
          {
            address: 'GA7FCCWP2YRFQWJ5M7BHBIXSMJJJBSUZWHCSVMRBXVTXM7RF4J6EUOJA',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'muxed',
      label: 'Muxed account',
      resultType: 'Muxed',
      summary: 'Muxed `M...` account with a 32-byte key and an 8-byte ID.',
      encoding: 'Base32',
      checks: [
        'prefix `M`',
        '69 characters',
        'Base32 encoding',
        'version byte `0x60`',
        '40-byte payload (32-byte key + 8-byte ID)',
        'CRC16-XModem checksum',
      ],
      checksum: 'verified',
      network: {
        scope: 'network-agnostic',
        note: 'Mainnet and testnet use the same `M...` format; the address does not encode a network.',
      },
      canonicalization: 'preserved',
      limitations: [
        'The embedded 64-bit muxed ID is not range-checked; only the enclosing checksum is verified.',
      ],
      examples: {
        valid: [
          'MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAABUTGI4',
        ],
        invalid: [
          {
            address:
              'MB7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAABUTGI4',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateXLM',
      kind: 'validator',
      summary: 'Validates one Stellar account address and returns its type.',
    },
    {
      name: 'validateXLMBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'Only SEP-23 account strkeys are supported: standard (`G...`) and muxed (`M...`) accounts. Other strkey types (`S...`, `T...`, `X...`, `P...`, `C...`, `L...`, `B...`, `W...`) return `INVALID_PREFIX`.',
  ],
  references: [
    {
      title: 'Stellar accounts',
      url: 'https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/accounts',
    },
    {
      title: 'SEP-23 Strkeys',
      url: 'https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0023.md',
    },
  ],
});

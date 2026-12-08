import type {TronAddressType} from '../../../src/chains/trx.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const trx = defineChainDoc<TronAddressType>({
  kind: 'chain',
  id: 'trx',
  title: 'TRON',
  summary: 'Validates TRON Base58Check addresses that start with `T`.',
  chain: 'TRON',
  formats: [
    {
      id: 'base58check',
      label: 'Base58Check T-address',
      resultType: 'TRON',
      summary: 'TRON account address with a 20-byte public key hash.',
      encoding: 'Base58Check',
      checks: [
        'prefix `T`',
        '34 characters',
        'Base58Check checksum',
        'version byte `0x41`',
      ],
      checksum: 'verified',
      network: {
        scope: 'network-agnostic',
        note: 'Version byte `0x41` is shared by mainnet, Shasta, and Nile; the address does not identify a network.',
      },
      canonicalization: 'preserved',
      examples: {
        valid: ['T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb'],
        invalid: [
          {
            address: 'T7z5Tf9jj1k2a4VZqL4mKjD6CZ1ePZa1w7',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
          {
            address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
            code: ValidationErrorCodes.INVALID_PREFIX,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateTRX',
      kind: 'validator',
      summary: 'Validates one TRON address and returns the `TRON` type.',
    },
    {
      name: 'validateTRXBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
    {
      name: 'validateTRC20',
      kind: 'alias',
      aliasOf: 'validateTRX',
      summary: 'Alias of `validateTRX` for TRC-20 token addresses.',
    },
    {
      name: 'validateTRC20Batch',
      kind: 'batch',
      summary: 'Batch alias of `validateTRXBatch`.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'Mainnet and testnet TRON addresses share the same format, so validation cannot tell which network you intend.',
  ],
  references: [
    {
      title: 'TRON address encoding',
      url: 'https://developers.tron.network/docs/encoding',
    },
    {
      title: 'TRC-20',
      url: 'https://developers.tron.network/docs/trc20',
    },
  ],
});

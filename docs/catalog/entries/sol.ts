import type {SolanaAddressType} from '../../../src/chains/sol.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const sol = defineChainDoc<SolanaAddressType>({
  kind: 'chain',
  id: 'sol',
  title: 'Solana',
  summary: 'Validates Solana-format 32-byte Base58 public keys.',
  chain: 'Solana',
  formats: [
    {
      id: 'base58-key',
      label: 'Base58 32-byte key',
      resultType: 'Solana',
      summary: 'Solana public key encoded as a 32-byte Base58 value.',
      encoding: 'Base58',
      checks: [
        '32-44 characters',
        'Base58 alphabet',
        'decodes to exactly 32 bytes',
      ],
      checksum: 'none',
      network: {
        scope: 'network-agnostic',
        note: 'The same 32-byte key format is used on Solana mainnet and its test clusters; the address does not encode a network.',
      },
      canonicalization: 'preserved',
      limitations: [
        'There is no checksum and no on-curve check; any Base58 value that decodes to exactly 32 bytes is accepted, including PDAs and off-curve keys.',
      ],
      examples: {
        valid: ['7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV'],
        invalid: [
          {
            address: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLt',
            code: ValidationErrorCodes.INVALID_FORMAT,
          },
          {
            address: '0EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV',
            code: ValidationErrorCodes.INVALID_ENCODING,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateSOL',
      kind: 'validator',
      summary: 'Validates one Solana-format public key and returns its type.',
    },
    {
      name: 'validateSOLBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED],
  limitations: [
    'A mistyped address that still decodes to 32 bytes passes validation.',
  ],
  references: [
    {
      title: 'Solana accounts',
      url: 'https://solana.com/docs/core/accounts',
    },
    {
      title: 'Program-derived addresses',
      url: 'https://solana.com/docs/core/pda',
    },
  ],
});

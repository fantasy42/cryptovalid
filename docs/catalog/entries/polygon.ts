import type {PolygonAddressType} from '../../../src/chains/polygon.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const polygon = defineChainDoc<PolygonAddressType>({
  kind: 'chain',
  id: 'polygon',
  title: 'Polygon',
  summary: 'Validates EVM-format addresses used on Polygon.',
  chain: 'Polygon',
  formats: [
    {
      id: 'evm-hex',
      label: 'EVM hex',
      resultType: 'Polygon',
      summary: 'EVM-format address with an optional EIP-55 checksum.',
      encoding: 'Hex',
      checks: [
        '`0x` or `0X` prefix',
        '42 characters',
        '40 hexadecimal characters',
        'EIP-55 checksum only for mixed case',
      ],
      checksum: 'conditional',
      checksumNote:
        'EIP-55 is verified only when the address mixes upper and lower case; all-lowercase and all-uppercase input is accepted without checksum verification.',
      network: {
        scope: 'network-agnostic',
        note: 'The same address is valid on Ethereum, BNB Smart Chain, and Polygon.',
      },
      canonicalization: 'evm-normalized',
      examples: {
        valid: ['0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'],
        invalid: [
          {
            address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validatePolygon',
      kind: 'validator',
      summary:
        'Validates one EVM-format address and returns the `Polygon` type.',
    },
    {
      name: 'validatePolygonBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
    {
      name: 'validateMatic',
      kind: 'alias',
      aliasOf: 'validatePolygon',
      summary: 'Alias of `validatePolygon` for MATIC token addresses.',
    },
    {
      name: 'validateMaticBatch',
      kind: 'batch',
      summary: 'Batch alias of `validatePolygonBatch`.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'The address does not encode a network, so the same value is valid on every EVM-compatible chain.',
  ],
  references: [{title: 'EIP-55', url: 'https://eips.ethereum.org/EIPS/eip-55'}],
});

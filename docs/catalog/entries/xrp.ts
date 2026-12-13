import type {XRPAddressType} from '../../../src/chains/xrp.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

export const xrp = defineChainDoc<XRPAddressType>({
  kind: 'chain',
  id: 'xrp',
  title: 'XRP',
  summary: 'Validates XRP Ledger classic addresses and mainnet X-Addresses.',
  chain: 'XRP',
  formats: [
    {
      id: 'classic',
      label: 'Classic address',
      resultType: 'Classic',
      summary: 'Classic `r...` address with a 20-byte AccountID.',
      encoding: 'Base58Check',
      checks: [
        'prefix `r`',
        '25-35 characters',
        'Base58Check checksum',
        'version byte `0x00`',
        '20-byte AccountID payload',
      ],
      checksum: 'verified',
      network: {
        scope: 'network-agnostic',
        note: 'Classic `r...` addresses are shared across XRP Ledger networks; the address does not encode a network.',
      },
      canonicalization: 'preserved',
      examples: {
        valid: ['rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh'],
        invalid: [
          {
            address: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTi',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'x-address-mainnet',
      label: 'X-Address (mainnet)',
      resultType: 'X-Address-Mainnet',
      summary:
        'Tagged mainnet X-Address with a 20-byte AccountID, 1-byte flag, and 8-byte tag.',
      encoding: 'Base58Check',
      checks: [
        'prefix `X`',
        '29-59 characters',
        'Base58Check checksum',
        'mainnet version bytes `0x05 0x44`',
        'flag byte `0x00` (no tag) or `0x01` (32-bit tag)',
        'reserved tag bytes zero',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      limitations: [
        'Testnet X-Addresses use version bytes `0x04 0x93`, start with `T`, and are not accepted.',
      ],
      examples: {
        valid: ['XVLhHMPHU98es4dbozjVtdWzVrDjtV18pX8yuPT7y4xaEHi'],
        invalid: [
          {
            address: 'X7f9HCLVp8scA6Eof9idVP6F8L6T8oQZqZ56qR8wAnTscEa',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
          {
            address: 'T7jkn8zYC2NhPdcbVxkiEXZGy56YiEE4P7uXRgpy5j4Q6S1',
            code: ValidationErrorCodes.INVALID_PREFIX,
          },
          {
            address: 'XVLhHMPHU98es4dbozjVtdWzVrDjtVxcDFEcKoPdMvzPFe3',
            code: ValidationErrorCodes.INVALID_FORMAT,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateXRP',
      kind: 'validator',
      summary: 'Validates one XRP Ledger address and returns its type.',
    },
    {
      name: 'validateXRPBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'Destination tags and X-Address tag/sequence semantics are not validated.',
  ],
  references: [
    {
      title: 'XRPL addresses',
      url: 'https://xrpl.org/docs/concepts/accounts/addresses',
    },
    {
      title: 'XLS-0005 tagged addresses',
      url: 'https://xls.xrpl.org/xls/XLS-0005-tagged-addresses.html',
    },
  ],
});

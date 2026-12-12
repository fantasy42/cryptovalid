import type {TONAddressType} from '../../../src/chains/ton.ts';

import {ValidationErrorCodes} from '../../../src/constants.ts';
import {CHECKSUM_NOT_OWNERSHIP, COMMON_NOT_VERIFIED} from '../common.ts';
import {defineChainDoc} from '../define.ts';

const USER_FRIENDLY_CHECKS = [
  '48 characters',
  'base64 or base64url alphabet',
  'decodes to 36 bytes',
  'CRC16-CCITT checksum (TON variant)',
] as const;

export const ton = defineChainDoc<TONAddressType>({
  kind: 'chain',
  id: 'ton',
  title: 'TON',
  summary:
    'Validates TON raw and user-friendly addresses across mainnet and testnet.',
  chain: 'TON',
  formats: [
    {
      id: 'raw',
      label: 'Raw',
      resultType: 'Raw',
      summary: 'Raw `workchain:hex` address without a checksum.',
      encoding: 'Decimal workchain + 64 hex characters',
      checks: [
        '`workchain:hex` structure',
        'decimal workchain matches its canonical string',
        '64 hexadecimal characters',
      ],
      checksum: 'none',
      network: {
        scope: 'network-agnostic',
        note: 'Raw addresses identify a workchain but not a network; the same format is used on mainnet and testnet.',
      },
      canonicalization: 'preserved',
      limitations: [
        'There is no checksum, and the workchain is only checked against its canonical decimal form, not a numeric range.',
      ],
      examples: {
        valid: [
          '0:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e3',
        ],
        invalid: [
          {
            address:
              '0:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e',
            code: ValidationErrorCodes.INVALID_FORMAT,
          },
          {
            address:
              '01:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e3',
            code: ValidationErrorCodes.INVALID_FORMAT,
          },
        ],
      },
    },
    {
      id: 'userfriendly-bounceable',
      label: 'User-friendly bounceable',
      resultType: 'UserFriendly-Bounceable',
      summary: 'Mainnet user-friendly address with the bounceable tag.',
      encoding: 'Base64 or base64url',
      checks: [
        ...USER_FRIENDLY_CHECKS,
        'bounceable tag `0x11`',
        'mainnet flag not set',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: [
          'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJB',
          'EQAs9VlT6S776tq3unJcP5Ogsj+ELLunLXuOb1EKcOQi4wJB',
        ],
        invalid: [
          {
            address: 'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJC',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'userfriendly-nonbounceable',
      label: 'User-friendly non-bounceable',
      resultType: 'UserFriendly-NonBounceable',
      summary: 'Mainnet user-friendly address with the non-bounceable tag.',
      encoding: 'Base64 or base64url',
      checks: [
        ...USER_FRIENDLY_CHECKS,
        'non-bounceable tag `0x51`',
        'mainnet flag not set',
      ],
      checksum: 'verified',
      network: {scope: 'mainnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['UQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi41-E'],
        invalid: [
          {
            address: 'UQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi41-F',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'userfriendly-testnet-bounceable',
      label: 'Testnet bounceable',
      resultType: 'UserFriendly-Testnet-Bounceable',
      summary: 'Testnet user-friendly address with the bounceable tag.',
      encoding: 'Base64 or base64url',
      checks: [
        ...USER_FRIENDLY_CHECKS,
        'bounceable tag `0x11`',
        'testnet flag set',
      ],
      checksum: 'verified',
      network: {scope: 'testnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['kQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi47nL'],
        invalid: [
          {
            address: 'kQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi47nM',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
    {
      id: 'userfriendly-testnet-nonbounceable',
      label: 'Testnet non-bounceable',
      resultType: 'UserFriendly-Testnet-NonBounceable',
      summary: 'Testnet user-friendly address with the non-bounceable tag.',
      encoding: 'Base64 or base64url',
      checks: [
        ...USER_FRIENDLY_CHECKS,
        'non-bounceable tag `0x51`',
        'testnet flag set',
      ],
      checksum: 'verified',
      network: {scope: 'testnet-only'},
      canonicalization: 'preserved',
      examples: {
        valid: ['0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO'],
        invalid: [
          {
            address: '0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QP',
            code: ValidationErrorCodes.INVALID_CHECKSUM,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateTON',
      kind: 'validator',
      summary: 'Validates one TON address and returns its type.',
    },
    {
      name: 'validateTONBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'User-friendly formats check the serialization tag and CRC16 but not the account state or workchain semantics.',
  ],
  references: [
    {
      title: 'TON address formats',
      url: 'https://docs.ton.org/foundations/addresses/formats',
    },
    {
      title: 'TON addresses overview',
      url: 'https://docs.ton.org/foundations/addresses/overview',
    },
  ],
});

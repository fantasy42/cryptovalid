import {ValidationErrorCodes} from '../../src/constants.ts';
import {COMMON_NOT_VERIFIED, REPO_BLOB} from './common.ts';
import {defineRouterDoc} from './define.ts';

export const ROUTE_SUMMARIES = [
  'EVM hex shape',
  'Bitcoin Base58 or Bech32 prefix',
  'Litecoin Base58 or Bech32 prefix',
  'TRON T-address',
  'XRP Classic or X-Address',
  'Stellar G/M account',
  'TON raw or user-friendly',
  'Solana Base58 shape',
] as const;

export const router = defineRouterDoc({
  id: 'any',
  title: 'Universal validation',
  summary:
    'Evaluates every matching chain validator and reports all accepting chains.',
  exports: [
    {
      name: 'validateAny',
      kind: 'validator',
      summary: 'Validates one address across every matching route.',
    },
    {
      name: 'validateAnyBatch',
      kind: 'batch',
      summary:
        'Validates an array of `BatchItem` values. Throws `TypeError` for a non-array.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED],
  limitations: [
    'A broad route can match an address intended for another chain.',
    '`chains` is typed as `string[]`; values are chain names but the field is not `SupportedChain[]`.',
    'A failure is the first failure from the first matching route, not a "most specific" failure in general.',
  ],
  references: [
    {
      title: 'Router source',
      url: `${REPO_BLOB}/src/any/routes.ts`,
    },
  ],
  examples: {
    valid: [
      {
        address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        chains: ['Ethereum', 'BNB', 'Polygon'],
      },
      {
        address: '3LpLGam2zqr9abEhjsW7t99g81Bavt3wY7',
        chains: ['Bitcoin', 'Litecoin'],
      },
      {
        address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
        chains: ['Bitcoin'],
      },
      {
        address: 'ltc1qv43gel3n5hktls3tl0rpz3qrt98t0pavgaec9w',
        chains: ['Litecoin'],
      },
      {
        address: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb',
        chains: ['TRON'],
      },
      {
        address: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh',
        chains: ['XRP'],
      },
      {
        address: 'XVLhHMPHU98es4dbozjVtdWzVrDjtV18pX8yuPT7y4xaEHi',
        chains: ['XRP'],
      },
      {
        address: 'GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B',
        chains: ['Stellar'],
      },
      {
        address: 'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJB',
        chains: ['TON'],
      },
      {
        address: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV',
        chains: ['Solana'],
      },
    ],
    invalid: [
      {
        address: 'random123',
        code: ValidationErrorCodes.UNSUPPORTED_TYPE,
      },
      {
        address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLz',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: 'LaMZFeV1XdQ6yo8AzdrUHPrgKyfFmMG53c',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwc',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTg',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address:
          'MB7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAABUTGI4',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: 'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJC',
        code: ValidationErrorCodes.INVALID_CHECKSUM,
      },
      {
        address: '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLt',
        code: ValidationErrorCodes.INVALID_FORMAT,
      },
    ],
  },
});

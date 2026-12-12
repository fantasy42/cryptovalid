import type {Catalog} from '../../docs/catalog/types.ts';
import type {BitcoinAddressType} from '../../src/chains/btc.ts';
import type {EthereumAddressType} from '../../src/chains/eth.ts';

import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  COMMON_NOT_VERIFIED,
} from '../../docs/catalog/common.ts';
import {
  defineAliasDoc,
  defineChainDoc,
  defineErrorCodes,
  defineRouterDoc,
} from '../../docs/catalog/define.ts';
import {ValidationErrorCodes} from '../../src/constants.ts';

const bitcoin = defineChainDoc<BitcoinAddressType>({
  kind: 'chain',
  id: 'btc',
  title: 'Bitcoin',
  summary: 'Validates Bitcoin mainnet legacy and SegWit addresses.',
  chain: 'Bitcoin',
  formats: [
    {
      id: 'p2pkh',
      label: 'P2PKH',
      resultType: 'P2PKH',
      summary: 'Legacy pay-to-public-key-hash address.',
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
      id: 'bech32',
      label: 'Bech32 v0',
      resultType: 'Bech32',
      summary: 'Native SegWit version 0 address.',
      encoding: 'Bech32',
      checks: [
        '`bc` HRP',
        'Bech32 checksum',
        'witness version 0',
        '20- or 32-byte program',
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
  ],
  exports: [
    {
      name: 'validateBTC',
      kind: 'validator',
      summary: 'Validates one Bitcoin mainnet address.',
    },
    {
      name: 'validateBTCBatch',
      kind: 'batch',
      summary: 'Validates an array of `BatchItem` values.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: [
    'SegWit results do not distinguish P2WPKH, P2WSH, P2TR, or P2A.',
  ],
  references: [
    {
      title: 'BIP173',
      url: 'https://github.com/bitcoin/bips/blob/master/bip-0173.mediawiki',
    },
  ],
});

const ethereum = defineChainDoc<EthereumAddressType>({
  kind: 'chain',
  id: 'eth',
  title: 'Ethereum',
  summary:
    'Validates EVM-format addresses shared by Ethereum, BNB, and Polygon.',
  chain: 'Ethereum',
  formats: [
    {
      id: 'evm',
      label: 'EVM hex',
      resultType: 'Ethereum',
      summary: 'EVM-format address with an optional EIP-55 checksum.',
      encoding: 'Hex',
      checks: [
        '`0x` or `0X` prefix',
        '40 hex characters',
        'EIP-55 only for mixed case',
      ],
      checksum: 'conditional',
      checksumNote:
        'EIP-55 is verified only when the address mixes upper and lower case.',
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
      name: 'validateETH',
      kind: 'validator',
      summary: 'Validates one EVM-format address.',
    },
    {
      name: 'validateETHBatch',
      kind: 'batch',
      summary: 'Validates an array of `BatchItem` values.',
    },
    {
      name: 'validateERC20',
      kind: 'alias',
      aliasOf: 'validateETH',
      summary: 'Alias of `validateETH`.',
    },
    {
      name: 'validateERC20Batch',
      kind: 'batch',
      summary: 'Batch alias of `validateETHBatch`.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED, CHECKSUM_NOT_OWNERSHIP],
  limitations: ['The address does not encode a network.'],
  references: [
    {
      title: 'EIP-55',
      url: 'https://eips.ethereum.org/EIPS/eip-55',
    },
  ],
});

const usdtErc20 = defineAliasDoc({
  kind: 'token-alias',
  id: 'usdt-erc20',
  title: 'USDT on Ethereum',
  summary: 'Validates the EVM address format used by USDT ERC-20 transfers.',
  target: 'eth',
  exports: [
    {
      name: 'validateUSDTERC20',
      kind: 'alias',
      aliasOf: 'validateERC20',
      summary: 'Alias of `validateERC20`.',
    },
    {
      name: 'validateUSDTERC20Batch',
      kind: 'batch',
      summary: 'Batch alias of `validateERC20Batch`.',
    },
  ],
  notVerified: [
    ...COMMON_NOT_VERIFIED,
    CHECKSUM_NOT_OWNERSHIP,
    ALIAS_NOT_VERIFIED,
  ],
  limitations: ['Does not verify the USDT token contract or balance.'],
  related: ['eth'],
  references: [{title: 'Tether', url: 'https://tether.to/'}],
});

const router = defineRouterDoc({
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
      summary: 'Validates an array of `BatchItem` values.',
    },
  ],
  notVerified: [...COMMON_NOT_VERIFIED],
  limitations: [
    'A broad route can match an address that was intended for another chain.',
  ],
  references: [
    {
      title: 'Router source',
      url: 'https://github.com/fantasy42/cryptovalid/blob/master/src/any/routes.ts',
    },
  ],
  examples: {
    valid: [
      {
        address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        chains: ['Ethereum', 'BNB', 'Polygon'],
      },
    ],
    invalid: [
      {
        address: 'not-an-address',
        code: ValidationErrorCodes.UNSUPPORTED_TYPE,
      },
    ],
  },
});

const errorCodes = defineErrorCodes([
  {
    code: ValidationErrorCodes.EMPTY,
    description: 'Address was empty or only whitespace.',
  },
  {
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    description: 'Checksum verification failed.',
  },
  {
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    description: 'Format or network is not supported by this validator.',
  },
]);

export const FIXTURE_CATALOG: Catalog = {
  entries: [bitcoin, ethereum, usdtErc20],
  router,
  errorCodes,
};

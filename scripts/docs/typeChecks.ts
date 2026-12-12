import type {EthereumAddressType} from '../../src/chains/eth.ts';

import {defineChainDoc} from '../../docs/catalog/define.ts';
import {ValidationErrorCodes} from '../../src/constants.ts';

/**
 * Compile-time guard for format result types.
 *
 * `defineChainDoc<EthereumAddressType>` must reject a `resultType` outside the
 * address-type union. The step verification runs the type checker over this
 * file, so removing the explicit generic or widening it to `string` makes the
 * `@ts-expect-error` directive unused and fails the build.
 */
export const invalidResultTypeDoc = defineChainDoc<EthereumAddressType>({
  kind: 'chain',
  id: 'type-check',
  title: 'Type check',
  summary: 'Compile-time guard fixture.',
  chain: 'Ethereum',
  formats: [
    {
      id: 'invalid',
      label: 'Invalid',
      // @ts-expect-error -- 'BNB' is not part of EthereumAddressType.
      resultType: 'BNB',
      summary: 'Invalid result type.',
      encoding: 'Hex',
      checks: ['none'],
      checksum: 'none',
      network: {scope: 'network-agnostic', note: 'Guard fixture.'},
      canonicalization: 'preserved',
      examples: {
        valid: ['0x0000000000000000000000000000000000000000'],
        invalid: [
          {
            address: '0x1',
            code: ValidationErrorCodes.INVALID_LENGTH,
          },
        ],
      },
    },
  ],
  exports: [
    {
      name: 'validateTypeCheck',
      kind: 'validator',
      summary: 'Guard fixture.',
    },
    {
      name: 'validateTypeCheckBatch',
      kind: 'batch',
      summary: 'Guard fixture batch.',
    },
  ],
  notVerified: [],
  limitations: [],
  references: [{title: 'EIP-55', url: 'https://eips.ethereum.org/EIPS/eip-55'}],
});

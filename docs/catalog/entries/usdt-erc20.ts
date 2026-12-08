import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  COMMON_NOT_VERIFIED,
  REPO_BLOB,
} from '../common.ts';
import {defineAliasDoc} from '../define.ts';

export const usdtErc20 = defineAliasDoc({
  kind: 'token-alias',
  id: 'usdt-erc20',
  title: 'USDT on Ethereum',
  summary:
    'Validates the EVM address format used by USDT ERC-20 transfers on Ethereum.',
  target: 'eth',
  exports: [
    {
      name: 'validateUSDTERC20',
      kind: 'alias',
      aliasOf: 'validateERC20',
      summary: 'Alias of `validateERC20` for USDT transfers on Ethereum.',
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
  limitations: [
    'USDT exists on several networks; this entry only validates the Ethereum (ERC-20) address format.',
  ],
  related: ['eth'],
  references: [
    {
      title: 'USDT ERC-20 wrapper source',
      url: `${REPO_BLOB}/src/aliases/usdt-erc20.ts`,
    },
  ],
});

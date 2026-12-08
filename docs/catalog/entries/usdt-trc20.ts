import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  COMMON_NOT_VERIFIED,
  REPO_BLOB,
} from '../common.ts';
import {defineAliasDoc} from '../define.ts';

export const usdtTrc20 = defineAliasDoc({
  kind: 'token-alias',
  id: 'usdt-trc20',
  title: 'USDT on TRON',
  summary: 'Validates the TRON address format used by USDT TRC-20 transfers.',
  target: 'trx',
  exports: [
    {
      name: 'validateUSDTTRC20',
      kind: 'alias',
      aliasOf: 'validateTRC20',
      summary: 'Alias of `validateTRC20` for USDT transfers on TRON.',
    },
    {
      name: 'validateUSDTTRC20Batch',
      kind: 'batch',
      summary: 'Batch alias of `validateTRC20Batch`.',
    },
  ],
  notVerified: [
    ...COMMON_NOT_VERIFIED,
    CHECKSUM_NOT_OWNERSHIP,
    ALIAS_NOT_VERIFIED,
  ],
  limitations: [
    'USDT exists on several networks; this entry only validates the TRON (TRC-20) address format.',
  ],
  related: ['trx'],
  references: [
    {
      title: 'USDT TRC-20 wrapper source',
      url: `${REPO_BLOB}/src/aliases/usdt-trc20.ts`,
    },
  ],
});

import {
  ALIAS_NOT_VERIFIED,
  CHECKSUM_NOT_OWNERSHIP,
  COMMON_NOT_VERIFIED,
  REPO_BLOB,
} from '../common.ts';
import {defineAliasDoc} from '../define.ts';

export const usdtBep20 = defineAliasDoc({
  kind: 'token-alias',
  id: 'usdt-bep20',
  title: 'USDT on BNB Smart Chain',
  summary:
    'Validates the EVM address format used by USDT BEP-20 transfers on BNB Smart Chain.',
  target: 'bnb',
  exports: [
    {
      name: 'validateUSDTBEP20',
      kind: 'alias',
      aliasOf: 'validateBEP20',
      summary:
        'Alias of `validateBEP20` for USDT transfers on BNB Smart Chain.',
    },
    {
      name: 'validateUSDTBEP20Batch',
      kind: 'batch',
      summary: 'Batch alias of `validateBEP20Batch`.',
    },
  ],
  notVerified: [
    ...COMMON_NOT_VERIFIED,
    CHECKSUM_NOT_OWNERSHIP,
    ALIAS_NOT_VERIFIED,
  ],
  limitations: [
    'USDT exists on several networks; this entry only validates the BNB Smart Chain (BEP-20) address format.',
  ],
  related: ['bnb'],
  references: [
    {
      title: 'USDT BEP-20 wrapper source',
      url: `${REPO_BLOB}/src/aliases/usdt-bep20.ts`,
    },
  ],
});

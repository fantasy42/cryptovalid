import type {EntryDoc} from './types.ts';

import {bnb} from './entries/bnb.ts';
import {btc} from './entries/btc.ts';
import {eth} from './entries/eth.ts';
import {ltc} from './entries/ltc.ts';
import {polygon} from './entries/polygon.ts';
import {usdtBep20} from './entries/usdt-bep20.ts';
import {usdtErc20} from './entries/usdt-erc20.ts';

/**
 * Ordered registry of chain and token-alias documentation specs.
 *
 * Entries are registered in documentation order (Bitcoin first), not file
 * order. The router and error-code docs live in `router.ts` and
 * `error-codes.ts`; later steps populate those modules and complete this
 * registry.
 */
export const ENTRY_DOCS: readonly EntryDoc[] = [
  btc,
  eth,
  bnb,
  polygon,
  ltc,
  usdtErc20,
  usdtBep20,
];

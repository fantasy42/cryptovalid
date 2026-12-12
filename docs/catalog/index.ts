import type {EntryDoc} from './types.ts';

import {bnb} from './entries/bnb.ts';
import {btc} from './entries/btc.ts';
import {eth} from './entries/eth.ts';
import {ltc} from './entries/ltc.ts';
import {polygon} from './entries/polygon.ts';
import {sol} from './entries/sol.ts';
import {ton} from './entries/ton.ts';
import {trx} from './entries/trx.ts';
import {usdtBep20} from './entries/usdt-bep20.ts';
import {usdtErc20} from './entries/usdt-erc20.ts';
import {usdtTrc20} from './entries/usdt-trc20.ts';
import {xlm} from './entries/xlm.ts';
import {xrp} from './entries/xrp.ts';

/**
 * Ordered registry of chain and token-alias documentation specs.
 *
 * Entries are registered in documentation order (Bitcoin first), not file
 * order. The router and error-code docs live in `router.ts` and
 * `error-codes.ts`.
 */
export const ENTRY_DOCS: readonly EntryDoc[] = [
  btc,
  eth,
  bnb,
  polygon,
  sol,
  trx,
  ltc,
  xrp,
  xlm,
  ton,
  usdtErc20,
  usdtBep20,
  usdtTrc20,
];

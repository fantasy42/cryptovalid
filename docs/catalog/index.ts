import type {EntryDoc} from './types.ts';

/**
 * Ordered registry of chain and token-alias documentation specs.
 *
 * Entries are registered in documentation order (Bitcoin first), not file
 * order. The router and error-code docs live in `router.ts` and
 * `error-codes.ts`; later steps populate those modules and this registry.
 */
export const ENTRY_DOCS: readonly EntryDoc[] = [];

import type {TronAddressType} from '../chains/trx';
import type {ValidationResult} from '../types';

import {validateTRC20, validateTRC20Batch} from '../chains/trx';

/**
 * Supported USDT TRC-20 address categories.
 */
export type USDTTRC20AddressType = TronAddressType;

/**
 * Result returned by `validateUSDTTRC20()`.
 */
export type USDTTRC20ValidationResult = ValidationResult<USDTTRC20AddressType>;

/**
 * Validates a USDT address on TRON (TRC-20).
 *
 * Alias of `validateTRC20`; applies the same Base58Check checks. It does not
 * verify the token contract, balance, or transfer eligibility, and version
 * byte `0x41` is shared by TRON mainnet and testnets.
 *
 * @param address - The USDT TRC-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/usdt-trc20.md
 */
export function validateUSDTTRC20(address: string): USDTTRC20ValidationResult {
  return validateTRC20(address);
}

/**
 * Validates a batch of USDT TRC-20 addresses.
 *
 * Alias for `validateTRC20Batch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateUSDTTRC20Batch = validateTRC20Batch;

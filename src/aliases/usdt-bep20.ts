import type {BNBAddressType} from '../chains/bnb';
import type {ValidationResult} from '../types';

import {validateBEP20, validateBEP20Batch} from '../chains/bnb';

/**
 * Supported USDT BEP-20 address categories.
 */
export type USDTBEP20AddressType = BNBAddressType;

/**
 * Result returned by `validateUSDTBEP20()`.
 */
export type USDTBEP20ValidationResult = ValidationResult<USDTBEP20AddressType>;

/**
 * Validates a USDT address on BNB Smart Chain (BEP-20).
 *
 * Alias of `validateBEP20`; applies the same EVM-format and conditional EIP-55
 * checks. It does not verify the token contract, balance, or transfer
 * eligibility.
 *
 * @param address - The USDT BEP-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/usdt-bep20.md
 */
export function validateUSDTBEP20(address: string): USDTBEP20ValidationResult {
  return validateBEP20(address);
}

/**
 * Validates a batch of USDT BEP-20 addresses.
 *
 * Alias for `validateBEP20Batch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateUSDTBEP20Batch = validateBEP20Batch;

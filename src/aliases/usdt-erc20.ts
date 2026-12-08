import type {EthereumAddressType} from '../chains/eth';
import type {ValidationResult} from '../types';

import {validateERC20, validateERC20Batch} from '../chains/eth';

/**
 * Supported USDT ERC-20 address categories.
 */
export type USDTERC20AddressType = EthereumAddressType;

/**
 * Result returned by `validateUSDTERC20()`.
 */
export type USDTERC20ValidationResult = ValidationResult<USDTERC20AddressType>;

/**
 * Validates a USDT address on Ethereum (ERC-20).
 *
 * Alias of `validateERC20`; applies the same EVM-format and conditional EIP-55
 * checks. It does not verify the token contract, balance, or transfer
 * eligibility.
 *
 * @param address - The USDT ERC-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/usdt-erc20.md
 */
export function validateUSDTERC20(address: string): USDTERC20ValidationResult {
  return validateERC20(address);
}

/**
 * Validates a batch of USDT ERC-20 addresses.
 *
 * Alias for `validateERC20Batch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateUSDTERC20Batch = validateERC20Batch;

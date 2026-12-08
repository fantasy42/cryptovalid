import type {ValidationResult} from '../types';

import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {getEVMLogic} from '../utils/evm';

/**
 * Supported BNB address categories.
 */
export type BNBAddressType = 'BNB';

/**
 * Result returned by `validateBNB()`.
 */
export type BNBValidationResult = ValidationResult<BNBAddressType>;

/**
 * Validates an EVM-format address as used by BNB Smart Chain.
 *
 * The address does not encode a network; the same value is valid on every
 * EVM-compatible chain. EIP-55 is verified only for mixed-case input, and
 * `address` is returned as `0x` followed by lowercase hex.
 *
 * @param address - The EVM address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/bnb.md
 */
export const validateBNB = createValidator<BNBAddressType>(getEVMLogic('BNB'));

/**
 * Validates a batch of EVM-format addresses.
 *
 * Wraps `validateBNB`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateBNBBatch = createBatchValidator(validateBNB);

/**
 * Validates a BEP-20 token address using the BNB Smart Chain EVM format.
 *
 * Alias of `validateBNB`; applies the same EVM-format and conditional EIP-55
 * checks. It does not verify the token contract, balance, or transfer
 * eligibility, and the address does not encode a network.
 *
 * @param address - The BEP-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/bnb.md
 */
export const validateBEP20 = validateBNB;

/**
 * Validates a batch of BEP-20 token addresses.
 *
 * Alias for `validateBNBBatch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateBEP20Batch = validateBNBBatch;

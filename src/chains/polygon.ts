import type {ValidationResult} from '../types';

import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {getEVMLogic} from '../utils/evm';

/**
 * Supported Polygon address categories.
 */
export type PolygonAddressType = 'Polygon';

/**
 * Result returned by `validatePolygon()`.
 */
export type PolygonValidationResult = ValidationResult<PolygonAddressType>;

/**
 * Validates an EVM-format address as used by Polygon.
 *
 * The address does not encode a network; the same value is valid on every
 * EVM-compatible chain. EIP-55 is verified only for mixed-case input, and
 * `address` is returned as `0x` followed by lowercase hex.
 *
 * @param address - The EVM address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/polygon.md
 */
export const validatePolygon = createValidator<PolygonAddressType>(
  getEVMLogic('Polygon')
);

/**
 * Validates a batch of EVM-format addresses.
 *
 * Wraps `validatePolygon`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validatePolygonBatch = createBatchValidator(validatePolygon);

/**
 * Validates a MATIC token address using the Polygon EVM format.
 *
 * Alias of `validatePolygon`; applies the same EVM-format and conditional
 * EIP-55 checks. It does not verify the token contract, balance, or transfer
 * eligibility, and the address does not encode a network.
 *
 * @param address - The MATIC address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/polygon.md
 */
export const validateMatic = validatePolygon;

/**
 * Validates a batch of MATIC token addresses.
 *
 * Alias for `validatePolygonBatch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateMaticBatch = validatePolygonBatch;

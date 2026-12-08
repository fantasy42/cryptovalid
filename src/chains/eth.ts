import type {ValidationResult} from '../types';

import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {getEVMLogic} from '../utils/evm';

/**
 * Supported Ethereum address categories.
 */
export type EthereumAddressType = 'Ethereum';

/**
 * Result returned by `validateETH()`.
 */
export type ETHValidationResult = ValidationResult<EthereumAddressType>;

/**
 * Validates an EVM-format address as used by Ethereum.
 *
 * The address does not encode a network; the same value is valid on every
 * EVM-compatible chain. EIP-55 is verified only for mixed-case input, and
 * `address` is returned as `0x` followed by lowercase hex.
 *
 * @param address - The EVM address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/eth.md
 */
export const validateETH = createValidator<EthereumAddressType>(
  getEVMLogic('Ethereum')
);

/**
 * Validates a batch of EVM-format addresses.
 *
 * Wraps `validateETH`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateETHBatch = createBatchValidator(validateETH);

/**
 * Validates an ERC-20 token address using the Ethereum EVM format.
 *
 * Alias of `validateETH`; applies the same EVM-format and conditional EIP-55
 * checks. It does not verify the token contract, balance, or transfer
 * eligibility, and the address does not encode a network.
 *
 * @param address - The ERC-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/eth.md
 */
export const validateERC20 = validateETH;

/**
 * Validates a batch of ERC-20 token addresses.
 *
 * Alias for `validateETHBatch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateERC20Batch = validateETHBatch;

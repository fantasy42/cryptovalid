import type {ValidationResult} from '../types';
import type {ValidationOutcome} from '../utils/createValidator';

import {base58} from '../utils/base58';
import {base58Check, mapBase58CheckError} from '../utils/base58Check';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/**
 * Supported Tron address categories.
 */
export type TronAddressType = 'TRON';

/**
 * Result returned by `validateTRX()`.
 */
export type TronValidationResult = ValidationResult<TronAddressType>;

/**
 * Validates a TRON-format address that starts with `T`.
 *
 * Verifies the Base58Check encoding, double-SHA256 checksum, 20-byte public
 * key hash, and version byte `0x41`. The same byte is shared by TRON mainnet
 * and testnets, so the address does not identify a network.
 *
 * @param address - The TRON address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/trx.md
 */
export const validateTRX = createValidator<TronAddressType>(
  (address, {failure, success}): ValidationOutcome<TronAddressType> => {
    if (!address.startsWith('T')) {
      return failure({
        code: ValidationErrorCodes.INVALID_PREFIX,
        message: 'Invalid TRON address prefix',
      });
    }

    if (address.length !== 34) {
      return failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Invalid TRON address length',
      });
    }

    const result = base58Check(address, {
      codec: base58,
      expectedVersion: 0x41,
    });

    if (!result.isValid) {
      return failure({
        code: mapBase58CheckError(result.code),
        message: result.message,
      });
    }

    return success({
      type: 'TRON',
      address,
    });
  }
);

/**
 * Validates a batch of TRON-format addresses.
 *
 * Wraps `validateTRX`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateTRXBatch = createBatchValidator(validateTRX);

/**
 * Validates a TRC-20 token address using the TRON address format.
 *
 * Alias of `validateTRX`; applies the same Base58Check checks. It does not
 * verify the token contract, balance, or transfer eligibility, and version
 * byte `0x41` is shared by TRON mainnet and testnets.
 *
 * @param address - The TRC-20 address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/trx.md
 */
export const validateTRC20 = validateTRX;

/**
 * Validates a batch of TRC-20 token addresses.
 *
 * Alias for `validateTRXBatch`.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateTRC20Batch = validateTRXBatch;

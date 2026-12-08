import type {ValidationResult} from '../types';
import type {ValidationOutcome} from '../utils/createValidator';

import {base58} from '../utils/base58';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/**
 * Supported Solana address categories.
 */
export type SolanaAddressType = 'Solana';

/**
 * Result returned by `validateSOL()`.
 */
export type SOLValidationResult = ValidationResult<SolanaAddressType>;

/**
 * Validates a Solana-format 32-byte public key.
 *
 * The address does not encode a network. The validator checks the Base58
 * alphabet and requires exactly 32 decoded bytes; there is no checksum and no
 * on-curve check, so PDAs and off-curve keys are accepted.
 *
 * @param address - The Solana address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/sol.md
 */
export const validateSOL = createValidator<SolanaAddressType>(
  (address, context): ValidationOutcome<SolanaAddressType> => {
    if (address.length < 32 || address.length > 44) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Invalid address length (expected 32-44 characters)',
      });
    }

    const decoded = base58.decodeUnsafe(address);
    if (!decoded) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Invalid Base58 encoding',
      });
    }

    if (decoded.length !== 32) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_FORMAT,
        message: 'Decoded public key must be exactly 32 bytes',
      });
    }

    return context.success({
      type: 'Solana',
      address,
    });
  }
);

/**
 * Validates a batch of Solana-format public keys.
 *
 * Wraps `validateSOL`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateSOLBatch = createBatchValidator(validateSOL);

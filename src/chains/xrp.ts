import type {ValidationResult} from '../types';
import type {ValidationOutcome} from '../utils/createValidator';

import {base58Xrp} from '../utils/base58';
import {base58Check, mapBase58CheckError} from '../utils/base58Check';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/**
 * Supported XRP Ledger address categories.
 */
export type XRPAddressType = 'Classic' | 'X-Address-Mainnet';

/**
 * Result returned by `validateXRP()`.
 */
export type XRPValidationResult = ValidationResult<XRPAddressType>;

/**
 * Validates an XRP Ledger address.
 *
 * Classic `r...` addresses are network-agnostic; X-Addresses (`X...`) are
 * mainnet-only and use mainnet version bytes. Both verify the double-SHA256
 * Base58Check checksum.
 *
 * @param address - The XRP address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/xrp.md
 */
export const validateXRP = createValidator<XRPAddressType>(
  (address, {failure, success}): ValidationOutcome<XRPAddressType> => {
    if (address.startsWith('r')) {
      if (address.length < 25 || address.length > 35) {
        return failure({
          code: ValidationErrorCodes.INVALID_LENGTH,
          message: 'Invalid Classic address length',
        });
      }

      const res = base58Check(address, {
        codec: base58Xrp,
        expectedVersion: 0x00,
      });

      if (!res.isValid) {
        return failure({
          code: mapBase58CheckError(res.code),
          message: res.message,
        });
      }

      if (res.payload.length !== 20) {
        return failure({
          code: ValidationErrorCodes.INVALID_LENGTH,
          message: 'Invalid Classic address payload',
        });
      }

      return success({
        type: 'Classic',
        address,
      });
    }

    if (address.startsWith('X')) {
      if (address.length < 29 || address.length > 59) {
        return failure({
          code: ValidationErrorCodes.INVALID_LENGTH,
          message: 'Invalid X-Address string length',
        });
      }

      const res = base58Check(address, {
        codec: base58Xrp,
        expectedVersion: [0x05, 0x44],
      });

      if (!res.isValid) {
        return failure({
          code: mapBase58CheckError(res.code),
          message: res.message,
        });
      }

      if (res.payload.length !== 29) {
        return failure({
          code: ValidationErrorCodes.INVALID_LENGTH,
          message: 'Invalid X-Address payload structure',
        });
      }

      return success({
        type: 'X-Address-Mainnet',
        address,
      });
    }

    return failure({
      code: ValidationErrorCodes.INVALID_PREFIX,
      message: 'Unsupported XRP address prefix',
    });
  }
);

/**
 * Validates a batch of XRP Ledger addresses.
 *
 * Wraps `validateXRP`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateXRPBatch = createBatchValidator(validateXRP);

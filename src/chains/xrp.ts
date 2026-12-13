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

// X-Address payload layout after the two version bytes (XLS-0005 §3.4):
// 20-byte AccountID, 1-byte flag, then an 8-byte little-endian tag.
const X_ADDRESS_FLAG_OFFSET = 20;
const X_ADDRESS_TAG_OFFSET = 21;
const X_ADDRESS_TAG_LENGTH = 8;
const X_ADDRESS_TAG_32_LENGTH = 4;
const X_ADDRESS_PAYLOAD_LENGTH = X_ADDRESS_TAG_OFFSET + X_ADDRESS_TAG_LENGTH;
const X_ADDRESS_FLAG_NO_TAG = 0x00;
const X_ADDRESS_FLAG_TAG_32 = 0x01;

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

      // Defense-in-depth: under the mainnet version bytes only a 35-byte
      // decoded buffer (a 47-character string) can begin with `X`, so any
      // string that gets here already has a 29-byte payload. The guard keeps
      // the fixed flag and tag offsets below in bounds if the version length
      // or codec changes.
      if (res.payload.length !== X_ADDRESS_PAYLOAD_LENGTH) {
        return failure({
          code: ValidationErrorCodes.INVALID_LENGTH,
          message: 'Invalid X-Address payload structure',
        });
      }

      // XLS-0005 §3.4.2 defines NO_TAG (0x00) and TAG_32 (0x01) as the usable
      // flags. TAG_64 (0x02) is reserved and every other value is unknown, so
      // neither can be decoded as a tag.
      const flag = res.payload[X_ADDRESS_FLAG_OFFSET];

      if (flag !== X_ADDRESS_FLAG_NO_TAG && flag !== X_ADDRESS_FLAG_TAG_32) {
        return failure({
          code: ValidationErrorCodes.INVALID_FORMAT,
          message: 'Unsupported X-Address flag byte',
        });
      }

      // XLS-0005 §3.4.2: unused tag bytes MUST be zero. NO_TAG reserves all
      // eight bytes; TAG_32 uses the first four and reserves the rest.
      const reservedFrom =
        flag === X_ADDRESS_FLAG_NO_TAG
          ? X_ADDRESS_TAG_OFFSET
          : X_ADDRESS_TAG_OFFSET + X_ADDRESS_TAG_32_LENGTH;

      for (let index = reservedFrom; index < res.payload.length; index++) {
        if (res.payload[index] !== 0) {
          return failure({
            code: ValidationErrorCodes.INVALID_FORMAT,
            message: 'Invalid X-Address reserved bytes',
          });
        }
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

import type {ValidationResult} from '../types';
import type {ValidationOutcome} from '../utils/createValidator';

import {crc16Ton} from '../utils/crc16';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/**
 * Supported TON address categories.
 */
export type TONAddressType =
  | 'Raw'
  | 'UserFriendly-Bounceable'
  | 'UserFriendly-NonBounceable'
  | 'UserFriendly-Testnet-Bounceable'
  | 'UserFriendly-Testnet-NonBounceable';

/**
 * Result returned by `validateTON()`.
 */
export type TONValidationResult = ValidationResult<TONAddressType>;

const BOUNCEABLE_TAG = 0x11;
const NON_BOUNCEABLE_TAG = 0x51;
const TEST_FLAG = 0x80;

const RAW_REGEXP = /^(-?\d+):([a-fA-F0-9]{64})$/i;
const FRIENDLY_REGEXP = /^[A-Za-z0-9+/_-]{48}$/;
// Canonical decimal spelling: no leading zeros, no `-0`, no `+` sign.
const CANONICAL_WORKCHAIN_REGEXP = /^(?:0|-?[1-9][0-9]*)$/;

/**
 * Validates a TON (The Open Network) address.
 *
 * Accepts raw `workchain:hex` addresses and user-friendly base64/base64url
 * addresses. User-friendly formats verify the CRC16 checksum and serialization
 * tag; raw addresses have no checksum.
 *
 * @param address - The TON address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/ton.md
 */
export const validateTON = createValidator<TONAddressType>(
  (address, context): ValidationOutcome<TONAddressType> => {
    if (address.includes(':')) {
      const match = RAW_REGEXP.exec(address);
      if (!match) {
        return context.failure({
          code: ValidationErrorCodes.INVALID_FORMAT,
          message: 'Invalid Raw address structure or malformed hex payload',
        });
      }

      const workchainString = match[1];

      // Test the decimal spelling directly. A numeric round-trip is only a
      // canonicality test below 2^53, where `String(Number(x))` stops
      // reproducing the input digits.
      if (!CANONICAL_WORKCHAIN_REGEXP.test(workchainString)) {
        return context.failure({
          code: ValidationErrorCodes.INVALID_FORMAT,
          message: 'Invalid workchain identifier',
        });
      }

      return context.success({
        type: 'Raw',
        address,
      });
    }

    if (FRIENDLY_REGEXP.test(address)) {
      const data = decodeBase64To36Bytes(address);

      // 34-byte payload + 2-byte CRC16
      const payload = data.subarray(0, 34);
      const incomingCrc = data.subarray(34, 36);
      const calculatedCrc = crc16Ton(payload);

      if (
        calculatedCrc[0] !== incomingCrc[0] ||
        calculatedCrc[1] !== incomingCrc[1]
      ) {
        return context.failure({
          code: ValidationErrorCodes.INVALID_CHECKSUM,
          message: 'Invalid address checksum',
        });
      }

      let tag = payload[0];
      let isTestOnly = false;

      if (tag & TEST_FLAG) {
        isTestOnly = true;
        tag ^= TEST_FLAG;
      }

      if (tag !== BOUNCEABLE_TAG && tag !== NON_BOUNCEABLE_TAG) {
        return context.failure({
          code: ValidationErrorCodes.INVALID_FORMAT,
          message: 'Unknown user-friendly address serialization tag',
        });
      }

      const isBounceable = tag === BOUNCEABLE_TAG;

      let resolvedType: TONAddressType;
      if (isTestOnly) {
        resolvedType = isBounceable
          ? 'UserFriendly-Testnet-Bounceable'
          : 'UserFriendly-Testnet-NonBounceable';
      } else {
        resolvedType = isBounceable
          ? 'UserFriendly-Bounceable'
          : 'UserFriendly-NonBounceable';
      }

      return context.success({
        type: resolvedType,
        address,
      });
    }

    return context.failure({
      code: ValidationErrorCodes.UNSUPPORTED_TYPE,
      message: 'Unsupported TON address format or character set',
    });
  }
);

/**
 * Validates a batch of TON addresses.
 *
 * Wraps `validateTON`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateTONBatch = createBatchValidator(validateTON);

function decodeBase64To36Bytes(src: string): Uint8Array {
  const normalized = src.replaceAll('-', '+').replaceAll('_', '/');

  const binaryString = atob(normalized);

  if (binaryString.length !== 36) {
    throw new Error('Byte length is not equal to 36');
  }

  return Uint8Array.from(binaryString, (c) => c.charCodeAt(0));
}

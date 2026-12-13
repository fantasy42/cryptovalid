import type {ValidationResult} from '../types';
import type {ValidationOutcome} from '../utils/createValidator';

import {decode, encode} from '../utils/base32';
import {crc16xmodem} from '../utils/crc16';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/**
 * Supported Stellar address categories.
 */
export type StellarAddressType = 'Standard' | 'Muxed';

/**
 * Result returned by `validateXLM()`.
 */
export type XLMValidationResult = ValidationResult<StellarAddressType>;

/**
 * Validates a Stellar-format account address.
 *
 * Accepts standard (`G...`) and muxed (`M...`) accounts and verifies the
 * Base32 encoding, version byte, payload length, and CRC16-XModem checksum.
 * The address does not encode a network.
 *
 * @param address - The Stellar address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/xlm.md
 */
export const validateXLM = createValidator<StellarAddressType>(
  (address, context): ValidationOutcome<StellarAddressType> => {
    if (!address.startsWith('G') && !address.startsWith('M')) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_PREFIX,
        message: 'Unsupported address format: must start with uppercase G or M',
      });
    }

    if (address.startsWith('G') && address.length !== 56) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Invalid length for standard address (expected 56 characters)',
      });
    }
    if (address.startsWith('M') && address.length !== 69) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Invalid length for muxed address (expected 69 characters)',
      });
    }

    let decoded: Uint8Array;
    try {
      decoded = decode(address);
    } catch {
      return context.failure({
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Invalid Base32 encoding',
      });
    }

    try {
      if (encode(decoded) !== address) {
        return context.failure({
          code: ValidationErrorCodes.INVALID_ENCODING,
          message: 'Invalid Base32 encoding',
        });
      }
    } catch {
      return context.failure({
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Invalid Base32 encoding',
      });
    }

    const expectedVersion = address.startsWith('G') ? 0x30 : 0x60; // G: 6<<3, M: 12<<3
    const expectedDataLength = address.startsWith('G') ? 32 : 40;

    if (decoded.length < 3) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Decoded payload too short',
      });
    }

    const versionByte = decoded[0];
    const payload = decoded.slice(0, -2); // version + data
    const checksum = decoded.slice(-2);
    const data = decoded.slice(1, -2);

    if (versionByte !== expectedVersion) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_VERSION,
        message: 'Invalid version byte',
      });
    }

    if (data.length !== expectedDataLength) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Invalid public key length',
      });
    }

    const expectedChecksum = crc16xmodem(payload);
    if (
      expectedChecksum[0] !== checksum[0] ||
      expectedChecksum[1] !== checksum[1]
    ) {
      return context.failure({
        code: ValidationErrorCodes.INVALID_CHECKSUM,
        message: 'Checksum mismatch',
      });
    }

    const type: StellarAddressType = address.startsWith('G')
      ? 'Standard'
      : 'Muxed';
    return context.success({
      type,
      address,
    });
  }
);

/**
 * Validates a batch of Stellar-format account addresses.
 *
 * Wraps `validateXLM`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateXLMBatch = createBatchValidator(validateXLM);

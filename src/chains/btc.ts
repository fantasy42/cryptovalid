import type {ValidationResult} from '../types';
import type {
  ValidationContext,
  ValidationOutcome,
} from '../utils/createValidator';

import {
  bech32,
  bech32m,
  fromWordsUnsafe,
  mapBech32Error,
} from '../utils/bech32';
import {base58} from '../utils/base58';
import {base58Check, mapBase58CheckError} from '../utils/base58Check';
import {createBatchValidator} from '../utils/createBatchValidator';
import {createValidator} from '../utils/createValidator';
import {ValidationErrorCodes} from '../constants';

/** BIP173/BIP350 limit for the whole Bech32/Bech32m string. */
const BECH32_MAX_LENGTH = 90;

/** BIP141/BIP350 witness program size limits for versions 1-16. */
const WITNESS_PROGRAM_MIN_LENGTH = 2;
const WITNESS_PROGRAM_MAX_LENGTH = 40;

/**
 * Supported Bitcoin address categories.
 *
 * SegWit results report the encoding: `Bech32` for witness v0 and `Bech32m`
 * for witness v1-16. They do not distinguish P2WPKH, P2WSH, P2TR, or P2A.
 */
export type BitcoinAddressType = 'P2PKH' | 'P2SH' | 'Bech32' | 'Bech32m';

/**
 * Result returned by `validateBTC()`.
 */
export type BTCValidationResult = ValidationResult<BitcoinAddressType>;

/**
 * Validates a Bitcoin mainnet address.
 *
 * Supports legacy Base58 (P2PKH `1...`, P2SH `3...`) and native SegWit
 * (Bech32 v0 `bc1q...`, Bech32m v1-16). Only mainnet addresses are accepted;
 * testnet, signet, and regtest addresses fail with `UNSUPPORTED_TYPE`.
 *
 * @param address - The Bitcoin address to validate.
 * @returns A `ValidationResult` indicating whether the address is valid and, if valid, its detected type.
 * @see https://github.com/fantasy42/cryptovalid/blob/master/docs/reference/btc.md
 */
export const validateBTC = createValidator<BitcoinAddressType>(
  (address, context): ValidationOutcome<BitcoinAddressType> => {
    const lowerAddr = address.toLowerCase();

    if (lowerAddr.startsWith('bc1')) {
      return validateBech32(address, lowerAddr, context);
    }

    if (address.startsWith('1') || address.startsWith('3')) {
      return validateBase58(address, context);
    }

    return context.failure({
      code: ValidationErrorCodes.UNSUPPORTED_TYPE,
      message: 'Unsupported address format or prefix',
    });
  }
);

/**
 * Validates a batch of Bitcoin mainnet addresses.
 *
 * Wraps `validateBTC`; processes all items and collects results in order.
 *
 * @param items - Array of addresses or `BatchItem` objects.
 * @returns Array of `BatchValidationResult`, preserving input order.
 * @throws {TypeError} When `items` is not an array.
 */
export const validateBTCBatch = createBatchValidator(validateBTC);

function validateBech32(
  original: string,
  lower: string,
  {success, failure}: ValidationContext<BitcoinAddressType>
): ValidationOutcome<BitcoinAddressType> {
  if (original !== lower && original !== original.toUpperCase()) {
    return failure({
      code: ValidationErrorCodes.MIXED_CASE,
      message: 'Mixed case is invalid for Bech32',
    });
  }

  if (lower.length > BECH32_MAX_LENGTH) {
    return failure({
      code: ValidationErrorCodes.INVALID_LENGTH,
      message: `Bech32/Bech32m address exceeds ${BECH32_MAX_LENGTH} characters`,
    });
  }

  let decoded;
  let isBech32m = false;

  // Try Bech32 (v0), fall back to Bech32m (v1+)
  const bech32Result = bech32.decodeDetailed(lower, BECH32_MAX_LENGTH);

  if (bech32Result.isValid) {
    decoded = bech32Result;
  } else {
    const bech32mResult = bech32m.decodeDetailed(lower, BECH32_MAX_LENGTH);

    if (!bech32mResult.isValid) {
      // Report why decoding failed instead of collapsing every reason into a
      // checksum error: a checksum is only verified once the string parses.
      return failure({
        code: mapBech32Error(bech32Result.code),
        message: bech32Result.message,
      });
    }

    decoded = bech32mResult;
    isBech32m = true;
  }

  if (decoded.prefix !== 'bc') {
    return failure({
      code: ValidationErrorCodes.INVALID_PREFIX,
      message: 'Invalid human-readable part (HRP) for Bitcoin',
    });
  }

  if (decoded.words.length === 0) {
    return failure({
      code: ValidationErrorCodes.INVALID_FORMAT,
      message: 'Missing witness version byte',
    });
  }

  const witnessVersion = decoded.words[0];

  if (witnessVersion > 16) {
    return failure({
      code: ValidationErrorCodes.INVALID_VERSION,
      message: 'Invalid witness version (must be 0-16)',
    });
  }

  if (witnessVersion === 0 && isBech32m) {
    return failure({
      code: ValidationErrorCodes.INVALID_ENCODING,
      message: 'Version 0 must use Bech32 encoding',
    });
  }

  if (witnessVersion >= 1 && !isBech32m) {
    return failure({
      code: ValidationErrorCodes.INVALID_ENCODING,
      message: 'Version 1+ must use Bech32m encoding',
    });
  }

  const programWords = decoded.words.slice(1);
  const programBytes = fromWordsUnsafe(programWords);
  if (!programBytes) {
    return failure({
      code: ValidationErrorCodes.INVALID_FORMAT,
      message:
        'Invalid witness program padding (excess or non-zero padding bits)',
    });
  }

  // BIP141/BIP350: witness programs are 2-40 bytes; v0 is 20 or 32 bytes.
  if (witnessVersion === 0) {
    if (programBytes.length !== 20 && programBytes.length !== 32) {
      return failure({
        code: ValidationErrorCodes.INVALID_LENGTH,
        message:
          'Invalid witness program length for version 0 (must be 20 or 32 bytes)',
      });
    }
  } else if (
    programBytes.length < WITNESS_PROGRAM_MIN_LENGTH ||
    programBytes.length > WITNESS_PROGRAM_MAX_LENGTH
  ) {
    return failure({
      code: ValidationErrorCodes.INVALID_LENGTH,
      message: `Invalid witness program length for version 1+ (must be ${WITNESS_PROGRAM_MIN_LENGTH}-${WITNESS_PROGRAM_MAX_LENGTH} bytes)`,
    });
  }

  return success({
    type: witnessVersion === 0 ? 'Bech32' : 'Bech32m',
    address: lower,
  });
}

function validateBase58(
  address: string,
  {success, failure}: ValidationContext<BitcoinAddressType>
): ValidationOutcome<BitcoinAddressType> {
  const result = base58Check(address, {codec: base58});

  if (!result.isValid) {
    return failure({
      code: mapBase58CheckError(result.code),
      message: result.message,
    });
  }

  // Mainnet version bytes: P2PKH=0x00 (1...), P2SH=0x05 (3...)
  const isP2PKH = result.version === 0x00;
  const isP2SH = result.version === 0x05;

  if (!isP2PKH && !isP2SH) {
    return failure({
      code: ValidationErrorCodes.UNSUPPORTED_TYPE,
      message: 'Unsupported Bitcoin address version',
    });
  }

  if (result.payload.length !== 20) {
    return failure({
      code: ValidationErrorCodes.INVALID_LENGTH,
      message:
        'Invalid public key hash or script hash length (must be 20 bytes)',
    });
  }

  return success({
    type: isP2PKH ? 'P2PKH' : 'P2SH',
    address,
  });
}

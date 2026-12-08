import {ValidationErrorCodes} from '../../src/constants.ts';
import {defineErrorCodes} from './define.ts';

export const ERROR_CODES = defineErrorCodes([
  {
    code: ValidationErrorCodes.NULL_OR_UNDEFINED,
    description: 'Input was `null`, `undefined`, or not a string.',
  },
  {
    code: ValidationErrorCodes.EMPTY,
    description: 'The address was empty or contained only whitespace.',
  },
  {
    code: ValidationErrorCodes.TOO_LONG,
    description: 'The address exceeds the 256-character input limit.',
  },
  {
    code: ValidationErrorCodes.INVALID_CHARACTERS,
    description:
      'The address contains control characters or characters outside printable ASCII.',
  },
  {
    code: ValidationErrorCodes.INVALID_FORMAT,
    description:
      'The address violates a format rule not covered by a more specific code.',
  },
  {
    code: ValidationErrorCodes.INVALID_PREFIX,
    description:
      'The address is missing the prefix required by the format or network.',
  },
  {
    code: ValidationErrorCodes.INVALID_LENGTH,
    description: 'The address length does not match the expected format.',
  },
  {
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    description:
      'A checksum verification failed, such as Base58Check, Bech32, EIP-55, or CRC16.',
  },
  {
    code: ValidationErrorCodes.INVALID_VERSION,
    description: 'A version byte or witness version is invalid or unsupported.',
  },
  {
    code: ValidationErrorCodes.INVALID_ENCODING,
    description: 'The underlying encoding could not be decoded.',
  },
  {
    code: ValidationErrorCodes.MIXED_CASE,
    description:
      'The address mixes cases where the format requires a single case.',
  },
  {
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    description:
      'The address uses a format, type, or network this validator does not support.',
  },
  {
    code: ValidationErrorCodes.INTERNAL_ERROR,
    description: 'An unexpected internal error interrupted validation.',
  },
]);

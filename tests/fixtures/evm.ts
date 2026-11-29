/**
 * Shared EVM address vectors used by more than one test suite.
 *
 * The official EIP-55 checksum reference vectors stay local to
 * `tests/utils/evm.test.ts` so their expected checksums remain explicit and
 * auditable. These are the common format-level values shared across suites.
 *
 * The canonical mixed-case address (vitalik.eth) anchors the casing and prefix
 * variants below so they cannot drift apart.
 */
const CHECKSUMMED_EIP55 = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

export const EVM_ADDRESSES = {
  valid: {
    /** Valid, mixed-case EIP-55 checksummed address (vitalik.eth). */
    checksummed: CHECKSUMMED_EIP55,
    /** Lowercase form of {@link CHECKSUMMED_EIP55}. */
    lowercase: CHECKSUMMED_EIP55.toLowerCase(),
    /** All-uppercase hex with the canonical lowercase `0x` prefix. */
    uppercase: `0x${CHECKSUMMED_EIP55.slice(2).toUpperCase()}`,
    /** Uppercase `0X` prefix with the original mixed-case checksum. */
    uppercasePrefix: `0X${CHECKSUMMED_EIP55.slice(2)}`,
    /** Valid EIP-55 address with leading zero nibbles. */
    leadingZero: '0x00006bF26964aF9D7eeD9E03E53415D37aA96045',
    /** The zero address is a structurally valid 20-byte EVM address. */
    zero: `0x${'0'.repeat(40)}`,
  },

  invalid: {
    /** Mixed-case address with one letter cased incorrectly. */
    checksumLetter: '0xd8dA6bF26964aF9D7eEd9e03E53415D37aA96045',
    /** Mixed-case address whose last digit differs; the checksum no longer matches. */
    checksumDigit: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96046',
    /** Too short to be a 42-character EVM address. */
    lengthShort: '0xd8da6bf26964af9d7eed9e03e53415d37aa96',
    /** Too long to be a 42-character EVM address. */
    lengthLong: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA960451',
    /** Correct length, but the second character is not `x`/`X`. */
    prefix: '0yd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
    /** Correct length and prefix, but the hex body contains a non-hex character. */
    hex: '0xG8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
  },
} as const;

import {describe, it, expect} from 'vite-plus/test';

import {validateTRX} from '../../src/chains/trx';
import {ValidationErrorCodes} from '../../src/constants';

describe('validatetrx', () => {
  describe('positive cases (valid mainnet)', () => {
    it('validates a standard TRON address (T-prefix)', () => {
      // TRON zero address (0x41 followed by 20 zero bytes).
      const address = 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb';
      const result = validateTRX(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('TRON');
        expect(result.address).toBe(address);
      }
    });

    it('validates another valid mainnet address', () => {
      const result = validateTRX('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');
      expect(result.isValid).toBe(true);
    });
  });

  describe('negative cases (invalid base58check)', () => {
    it('fails on invalid characters (0, O, I, l)', () => {
      const result = validateTRX('T7z5Tf9jj1k2a4VZqL4mKjD6CZ1ePZa1wO'); // 'O' instead of '6'
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
      }
    });

    it('fails on base58 checksum mismatch', () => {
      // Swapping last character from 6 to 7
      const result = validateTRX('T7z5Tf9jj1k2a4VZqL4mKjD6CZ1ePZa1w7');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });

    it('fails on incorrect payload length', () => {
      const result = validateTRX('T7z5Tf9jj1k2a4VZqL4mKjD6CZ1ePZa1'); // Too short
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toContain('length');
      }
    });

    it('fails on a non-T prefix (Bitcoin address)', () => {
      // A valid BTC address (starts with 1, version 0x00) is rejected by the
      // TRON `T` prefix gate before Base58Check runs.
      const result = validateTRX('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });

    it('fails on a valid-checksum address with the wrong version byte', () => {
      // 0x42 || 20 zero bytes with a recomputed double-SHA256 checksum. It is
      // a well-formed 34-character Base58Check string that starts with `T`,
      // so only the `expectedVersion: 0x41` check rejects it.
      const address = 'TZJozAg1ruapycCicgz31GxvYJ1G1qELV7';
      const result = validateTRX(address);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_VERSION);
        expect(result.message).toBe('Version mismatch');
        expect(result.original).toBe(address);
      }
    });
  });

  describe('edge cases', () => {
    it('handles unexpected formats', () => {
      const r1 = validateTRX('ethereum_style_0x123...');
      expect(r1.isValid).toBe(false);
      if (!r1.isValid) {
        expect(r1.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }

      const r2 = validateTRX('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
      expect(r2.isValid).toBe(false);
      if (!r2.isValid) {
        expect(r2.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });
  });
});

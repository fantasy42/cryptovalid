import {describe, it, expect} from 'vite-plus/test';

import {validateSOL, validateSOLBatch} from '../../src/chains/sol';
import {ValidationErrorCodes} from '../../src/constants';

describe('validateSOL', () => {
  describe('positive cases (valid mainnet)', () => {
    it('accepts a standard wallet address', () => {
      const result = validateSOL('7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV');
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Solana');
    });

    it('accepts a PDA-like address (off-curve key)', () => {
      const result = validateSOL(
        '6bG28uJMiDi7xGkGsJXY8CtkhkxCJPkKLNV2Dffz2ZHX'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Solana');
    });

    it('accepts the 32-character boundary (System Program id)', () => {
      const address = '1'.repeat(32);
      const result = validateSOL(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Solana');
        expect(result.address).toBe(address);
      }
    });

    it('accepts the 44-character boundary', () => {
      const address = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
      const result = validateSOL(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Solana');
        expect(result.address).toBe(address);
      }
    });
  });

  describe('negative cases (invalid format)', () => {
    it('rejects strings shorter than 32 characters', () => {
      const result = validateSOL('1'.repeat(31));
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toContain('32-44');
      }
    });

    it('rejects strings longer than 44 characters', () => {
      const result = validateSOL(
        '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtVaa'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toContain('32-44');
      }
    });

    it('rejects characters outside the Base58 alphabet', () => {
      const withZero = validateSOL(
        '0EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV'
      );
      expect(withZero.isValid).toBe(false);
      if (!withZero.isValid) {
        expect(withZero.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
        expect(withZero.message).toContain('Base58');
      }

      const withWhitespace = validateSOL(
        '7EcDhSYGxXyscszYEp35KHN8vvw3 svAuLKTzXwCFLtV'
      );
      expect(withWhitespace.isValid).toBe(false);
      if (!withWhitespace.isValid) {
        expect(withWhitespace.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
      }
    });

    it('checks the character-length gate before decoding', () => {
      const shortInvalid = validateSOL('0'.repeat(31));
      expect(shortInvalid.isValid).toBe(false);
      if (!shortInvalid.isValid) {
        expect(shortInvalid.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(shortInvalid.message).toContain('32-44');
      }

      const validLengthInvalidCharacter = validateSOL('0'.repeat(32));
      expect(validLengthInvalidCharacter.isValid).toBe(false);
      if (!validLengthInvalidCharacter.isValid) {
        expect(validLengthInvalidCharacter.code).toBe(
          ValidationErrorCodes.INVALID_ENCODING
        );
      }
    });

    it('rejects Base58 that decodes to fewer than 32 bytes', () => {
      const result = validateSOL('2n4E4gULW4M3n5Y4Sj1jL6k9p9zZ8g3GwXbQ1DpQF8k');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toContain('32 bytes');
      }
    });

    it('rejects Base58 that decodes to more than 32 bytes', () => {
      const result = validateSOL('z'.repeat(44));
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toContain('32 bytes');
      }
    });
  });
});

describe('validateSOLBatch', () => {
  it('delegates to validateSOL and preserves order and index', () => {
    const valid = '7EcDhSYGxXyscszYEp35KHN8vvw3svAuLKTzXwCFLtV';
    const invalid = 'z'.repeat(44);

    const results = validateSOLBatch([valid, invalid]);

    expect(results).toHaveLength(2);

    expect(results[0]).toMatchObject({
      isValid: true,
      type: 'Solana',
      address: valid,
      original: valid,
      index: 0,
    });
    expect(results[1]).toMatchObject({
      isValid: false,
      code: ValidationErrorCodes.INVALID_LENGTH,
      index: 1,
    });

    expect(results[0]).toEqual({...validateSOL(valid), index: 0});
    expect(results[1]).toEqual({...validateSOL(invalid), index: 1});
  });
});

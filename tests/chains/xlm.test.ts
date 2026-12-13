import {describe, it, expect} from 'vite-plus/test';

import {validateXLM} from '../../src/chains/xlm';
import {ValidationErrorCodes} from '../../src/constants';

describe('validateXLM', () => {
  describe('positive cases (valid mainnet)', () => {
    it('accepts a standard G… address', () => {
      const result = validateXLM(
        'GCDNJUBQSX7AJWLJACMJ7I4BC3Z47BQUTMHEICZLE6MU4KQBRYG5JY6B'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Standard');
    });

    it('accepts a muxed M… address', () => {
      const result = validateXLM(
        'MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAABUTGI4'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Muxed');
    });
  });

  describe('negative cases (invalid format)', () => {
    it('rejects unsupported prefix (S, B, etc.)', () => {
      const r1 = validateXLM(
        'SAAAAAAAAAAAAAB7BQ2L7E5NBWMXDUCMZSIPOBKRDSBYVLMXGFA5FSSUBWBK7H53A5OPM'
      );
      expect(r1.isValid).toBe(false);
      if (!r1.isValid) {
        expect(r1.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }

      const r2 = validateXLM(
        'BAAAAAAAAAAAAAB7BQ2L7E5NBWMXDUCMZSIPOBKRDSBYVLMXGFA5FSSUBWBK7H53A5OPM'
      );
      expect(r2.isValid).toBe(false);
      if (!r2.isValid) {
        expect(r2.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });

    it('rejects wrong-case addresses', () => {
      // A fully lowercase address fails the case-sensitive prefix check, so
      // the message must name the uppercase form. Mixed case passes the
      // prefix check and fails the SEP-23 round-trip rule instead.
      const lowercase = validateXLM(
        'ga7qynf7sowq3glr2bgmzehxavirza4kvwltjjfc7mgxua74p7ujvsgz'
      );
      expect(lowercase.isValid).toBe(false);
      if (!lowercase.isValid) {
        expect(lowercase.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
        expect(lowercase.message).toContain('uppercase G or M');
      }

      const mixedCase = validateXLM(
        'Ga7qynf7sowq3glr2bgmzehxavirza4kvwltjjfc7mgxua74p7ujvsgz'
      );
      expect(mixedCase.isValid).toBe(false);
      if (!mixedCase.isValid) {
        expect(mixedCase.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
      }
    });

    it('rejects wrong length for G', () => {
      const result = validateXLM(
        'GA7FCCWP2YRFQWJ5M7BHBIXSMJJJBSUZWHCSVMRBXVTXM7RF4J6EUOJ'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
      }
    });

    it('rejects wrong length for M', () => {
      const result = validateXLM(
        'MAAAAAAAAAAAAAB7BQ2L7E5NBWMXDUCMZSIPOBKRDSBYVLMXGFA5FSSUBWBK7H53A5OP'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
      }
    });

    it("rejects the non-canonical alias '1' for 'I'", () => {
      // '1' decodes as 'I' (src/utils/base32.ts), so this input fails the
      // SEP-23 round-trip rule rather than the character check.
      const result = validateXLM(
        'GA7FCCWP2YRFQWJ5M7BHBIXSMJJJBSUZWHCSVMRBXVTXM7RF4J6EUO17'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
        expect(result.message).toContain('Base32');
      }
    });

    it('rejects a character outside the Base32 alphabet', () => {
      // '8' is neither in the RFC 4648 alphabet nor an accepted alias. The
      // decoder rejects it today; the round-trip rule would reject it too.
      const result = validateXLM(
        'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSG8'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
        expect(result.message).toContain('Base32');
      }
    });

    it('rejects a muxed address with a non-zero unused trailing bit', () => {
      // SEP-23 invalid vector: 43 bytes encoded as 69 symbols leaves one
      // unused bit set. The round-trip check rejects this non-canonical form.
      const result = validateXLM(
        'MA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAAAACJUR'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
        expect(result.message).toContain('Base32');
      }
    });

    it('rejects bad checksum', () => {
      // Change last char from 7 to A (valid base32) to break checksum
      const result = validateXLM(
        'GA7FCCWP2YRFQWJ5M7BHBIXSMJJJBSUZWHCSVMRBXVTXM7RF4J6EUOJA'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });
  });

  describe('version byte', () => {
    it('rejects a standard address with a non-zero algorithm specifier', () => {
      // SEP-23 invalid vector: the low 3 bits of the version byte are 7. Its
      // CRC is valid, so only the version-byte check rejects it.
      const result = validateXLM(
        'G47QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVP2I'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_VERSION);
        expect(result.message).toContain('Invalid version byte');
      }
    });

    it('rejects a muxed address with a non-zero algorithm specifier', () => {
      // SEP-23 invalid vector: the version byte is 0x67, so the CRC no longer
      // matches. `INVALID_VERSION` pins that this check runs before the CRC.
      const result = validateXLM(
        'M47QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJUAAAAAAAAAAAACJUQ'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_VERSION);
        expect(result.message).toContain('Invalid version byte');
      }
    });
  });
});

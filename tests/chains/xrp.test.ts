import {describe, it, expect} from 'vite-plus/test';

import {validateXRP} from '../../src/chains/xrp';
import {ValidationErrorCodes} from '../../src/constants';

describe('validateXRP', () => {
  describe('positive cases (valid addresses)', () => {
    it('validates a standard classic r-address', () => {
      const address = 'rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh';
      const result = validateXRP(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Classic');
        expect(result.address).toBe(address);
      }
    });

    it('validates a mainnet x-address', () => {
      const address = 'XVLhHMPHU98es4dbozjVtdWzVrDjtV18pX8yuPT7y4xaEHi';
      const result = validateXRP(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('X-Address-Mainnet');
      }
    });
  });

  describe('negative cases (invalid base58)', () => {
    it('fails on invalid characters (0, O, I, l)', () => {
      const result = validateXRP('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTO');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
      }
    });

    it('fails on base58 checksum mismatch', () => {
      const result = validateXRP('rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTi');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });

    it('fails on Classic string length below the minimum', () => {
      const result = validateXRP('rHb9CJAWyB4rj91VRWn96Dk');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toBe('Invalid Classic address length');
      }
    });

    it('fails on Classic payload length (19-byte AccountID)', () => {
      // 33 characters with a valid checksum over version 0x00 and 19 payload bytes.
      const result = validateXRP('rhkzEf8RvhEjJ6ykbYxmZg9312qiJxu6p');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toBe('Invalid Classic address payload');
      }
    });
  });

  describe('negative cases (X-Address specific)', () => {
    it('fails on X-Address prefix tampering', () => {
      const tampered = 'X7f9HCLVp8scA6Eof9idVP6F8L6T8oQZqZ56qR8wAnTscEa';
      const result = validateXRP(tampered);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });

    it('rejects the testnet X-Address prefix', () => {
      const testnetAddr = 'T7jkn8zYC2NhPdcbVxkiEXZGy56YiEE4P7uXRgpy5j4Q6S1';
      const result = validateXRP(testnetAddr);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
        expect(result.message).toContain('Unsupported XRP address prefix');
      }
    });

    it('fails on X-Address version mismatch', () => {
      // The official no-tag vector with the second version byte set to 0x45
      // and the checksum recomputed.
      const result = validateXRP(
        'XWefhSGM3bMt39McvTCeFnQWzLj5KNSFvsn2KDQ36ZgDutv'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_VERSION);
        expect(result.message).toContain('Version mismatch');
      }
    });

    it('fails on a truncated X-Address (checksum mismatch)', () => {
      const result = validateXRP('XVLhHMPHU98es4dbozjVtdWzVrDjtV18pX8yuPT7');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });

    it('fails on X-Address length below the minimum', () => {
      const result = validateXRP('X' + 'p'.repeat(27));
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toBe('Invalid X-Address string length');
      }
    });

    it('fails on X-Address length above the maximum', () => {
      const result = validateXRP('X' + 'p'.repeat(59));
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(result.message).toBe('Invalid X-Address string length');
      }
    });
  });

  describe('X-Address payload structure (XLS-0005)', () => {
    it('rejects an unknown flag byte', () => {
      const result = validateXRP(
        'XVLhHMPHU98es4dbozjVtdWzVrDjtVxcDFEcKoPdMvzPFe3'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toBe('Unsupported X-Address flag byte');
      }
    });

    it('rejects the highest unknown flag byte', () => {
      const result = validateXRP(
        'XVLhHMPHU98es4dbozjVtdWzVrDjtixrEKteMKRq2cTWip9'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toBe('Unsupported X-Address flag byte');
      }
    });

    it('rejects the reserved TAG_64 flag byte', () => {
      const result = validateXRP(
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV18pX8zeUygYrCgrPh'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toBe('Unsupported X-Address flag byte');
      }
    });

    it('rejects nonzero reserved bytes on an untagged X-Address', () => {
      const result = validateXRP(
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV53jAjzVVnrjGEbtD6'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toBe('Invalid X-Address reserved bytes');
      }
    });

    it('rejects nonzero reserved bytes after a 32-bit tag', () => {
      const result = validateXRP(
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV8xvjGRa8CnEKj1Mn5'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toBe('Invalid X-Address reserved bytes');
      }
    });

    it('accepts X-Addresses whose reserved bytes are zero', () => {
      const addresses = [
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV5fdx1mHp98tDMoQXb',
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV8AqEL4xcZj5whKbmc',
        'XVLhHMPHU98es4dbozjVtdWzVrDjtV8xvjGQTYPiAx6gwDC',
      ];

      for (const address of addresses) {
        const result = validateXRP(address);
        expect(result.isValid).toBe(true);
        if (result.isValid) {
          expect(result.type).toBe('X-Address-Mainnet');
        }
      }
    });
  });

  describe('edge cases', () => {
    it('handles other chain formats (ETH and BTC)', () => {
      const r1 = validateXRP('0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
      expect(r1.isValid).toBe(false);
      if (!r1.isValid) {
        expect(r1.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }

      const r2 = validateXRP('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4');
      expect(r2.isValid).toBe(false);
      if (!r2.isValid) {
        expect(r2.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });

    it('fails on unsupported start characters', () => {
      const r1 = validateXRP('sHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
      expect(r1.isValid).toBe(false);
      if (!r1.isValid) {
        expect(r1.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }

      const r2 = validateXRP('1Hb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
      expect(r2.isValid).toBe(false);
      if (!r2.isValid) {
        expect(r2.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });

    it('is case sensitive', () => {
      const result = validateXRP('RHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
      }
    });
  });
});

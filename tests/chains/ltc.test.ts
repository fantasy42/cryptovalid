import type {ValidationErrorCode} from '../../src/constants';

import {describe, it, expect} from 'vite-plus/test';

import {validateLTC} from '../../src/chains/ltc';
import {ValidationErrorCodes} from '../../src/constants';

/**
 * Asserts an exact failure code, a message fragment, and the trimmed
 * `original` for an address expected to be rejected.
 */
function expectInvalid(
  address: string,
  code: ValidationErrorCode,
  message: string
): void {
  const result = validateLTC(address);

  expect(result.isValid).toBe(false);
  if (!result.isValid) {
    expect(result.code).toBe(code);
    expect(result.message).toContain(message);
    expect(result.original).toBe(address);
  }
}

describe('validateLTC', () => {
  describe('positive cases (valid mainnet)', () => {
    it('validates legacy P2PKH (starts with L)', () => {
      const result = validateLTC('LaMZFeV1XdQ6yo8AzdrUHPrgKyfFmMG53b');
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('P2PKH');
    });

    it('validates modern P2SH (starts with M)', () => {
      const result = validateLTC('MT2UaUAzwxhaP6WbqkVThnQ5Shn2zYZEh6');
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('P2SH');
    });

    it('validates legacy P2SH (starts with 3)', () => {
      const result = validateLTC('3LpLGam2zqr9abEhjsW7t99g81Bavt3wY7');
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('P2SH');
    });

    it('validates native SegWit v0 (Bech32)', () => {
      const result = validateLTC('ltc1qv43gel3n5hktls3tl0rpz3qrt98t0pavgaec9w');
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Bech32');
    });

    it('validates native SegWit v0 P2WSH (32-byte program)', () => {
      const address =
        'ltc1qa9dykljtgeayhm8ygx25sc22p0wzgudpe4hw9dyvaz0ye3j5kduq9mf68z';
      const result = validateLTC(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Bech32');
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
    });

    it('validates Taproot v1 (Bech32m)', () => {
      const result = validateLTC(
        'ltc1px9hnhzeryfrdq8srwtxj40phw8scg29euc726hg28xy96frk089q3d3t5f'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) expect(result.type).toBe('Bech32m');
    });
  });

  describe('negative cases (invalid Base58)', () => {
    it('fails on invalid characters (0, O, I, l)', () => {
      const invalid = 'LbgJgM5YnLzP6M5Wq5V6yYZLqVq5V6yYZLqO'; // O instead of V
      const result = validateLTC(invalid);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_ENCODING);
      }
    });

    it('fails on Base58 checksum mismatch', () => {
      const invalid = 'LbgJgM5YnLzP6M5Wq5V6yYZLqVq5V6yYZLqF'; // last char changed
      const result = validateLTC(invalid);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('Checksum mismatch');
      }
    });

    it.each([
      {
        label: '1-byte payload (version 0x05)',
        address: '3VYhzxys',
      },
      {
        label: '12-byte payload (version 0x05)',
        address: '3jBfPYx2odXpJArmSnxYrPQ',
      },
      {
        label: '5-byte payload (version 0x30, 3 prefix)',
        address: '3hQnq6k2RSauVP',
      },
      {
        label: '5-byte payload (version 0x32, 3 prefix)',
        address: '3ovnKgpEZ43dRx',
      },
    ])('fails on incorrect payload length: $label', ({address}) => {
      expectInvalid(
        address,
        ValidationErrorCodes.INVALID_LENGTH,
        'must be 20 bytes'
      );
    });

    it('fails on unsupported version byte (Bitcoin address)', () => {
      const btcAddress = '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa';
      const result = validateLTC(btcAddress);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });
  });

  describe('negative cases (invalid Bech32/Bech32m)', () => {
    it('fails on mixed-case', () => {
      const mixed = 'ltc1qW508d6qejxtdg4y5r3zarvary0C5xw7kv8f3t4';
      const result = validateLTC(mixed);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.MIXED_CASE);
        expect(result.message).toContain('Mixed case');
      }
    });

    it('fails on invalid HRP (bc1)', () => {
      const bcAddress = 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';
      const result = validateLTC(bcAddress);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });

    it('fails on invalid checksum', () => {
      const invalid = 'ltc1qyl0g7j3ew5czqzyjrxcth5p5u6hx0p2g5y2z2b';
      const result = validateLTC(invalid);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('checksum');
      }
    });

    // Zero-filled v0 programs of every rejected length, generated once with the
    // repository Bech32 codec. Each checksum is valid, so the length rule is
    // what must reject them.
    it.each([
      {
        label: '2-byte program',
        address: 'ltc1qqqqqwunnch',
      },
      {
        label: '16-byte program',
        address: 'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqfl8hru',
      },
      {
        label: '19-byte program (below 20)',
        address: 'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq3fjcaj',
      },
      {
        label: '21-byte program (above 20)',
        address: 'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqe3zge0',
      },
      {
        label: '31-byte program (below 32)',
        address:
          'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq5qmfav',
      },
      {
        label: '33-byte program (above 32)',
        address:
          'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqd6yaau',
      },
    ])('fails on v0 witness program length: $label', ({address}) => {
      expectInvalid(
        address,
        ValidationErrorCodes.INVALID_LENGTH,
        '20 or 32 bytes'
      );
    });

    it('fails on encoding-version mismatch (v1 with Bech32)', () => {
      const malformed =
        'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhc79vu';
      const result = validateLTC(malformed);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toMatch(/INVALID_CHECKSUM|INVALID_ENCODING/);
      }
    });
  });

  describe('wrong-network addresses', () => {
    // Litecoin Core `key_io_valid.json` test/regtest vectors plus a zero-filled
    // 66-byte `tmweb` MWEB payload. Each checksum is valid, so dispatch is what
    // must reject them.
    it.each([
      {
        label: 'testnet P2PKH (version byte 0x6f)',
        address: 'mwXn5Vhicdav8Av3KMokx4YNuHoGRKxtWs',
      },
      {
        label: 'testnet P2SH (version byte 0xc4)',
        address: 'QXaUgLHkZcbJb2j5XgMYzY8cF9YM48Y81Z',
      },
      {
        label: 'testnet Bech32 (tltc HRP)',
        address: 'tltc1qpftpsvdn6mjp8celrkj0qxqy4jlapl959rlwg9',
      },
      {
        label: 'regtest Bech32 (rltc HRP)',
        address: 'rltc1q3kquwp848h4juq7rl5q3wqsr29pd3d6wprzz8k',
      },
      {
        label: 'testnet MWEB Bech32 (tmweb HRP)',
        address:
          'tmweb1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqmhk420',
      },
    ])('rejects $label', ({address}) => {
      expectInvalid(
        address,
        ValidationErrorCodes.UNSUPPORTED_TYPE,
        'Unsupported address format or prefix'
      );
    });
  });

  describe('edge cases', () => {
    it('handles unsupported prefixes', () => {
      const result = validateLTC('random_string');
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });

    it('handles extremely long strings gracefully', () => {
      const long = 'ltc1' + 'q'.repeat(200);
      const result = validateLTC(long);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBeDefined();
      }
    });
  });
});

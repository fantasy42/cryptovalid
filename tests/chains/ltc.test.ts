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

    it('validates an unknown witness version 2 (minimum 2-byte program)', () => {
      // Litecoin Core `key_io_valid.json` vector.
      const address = 'ltc1zjwls6j8c4u';
      const result = validateLTC(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Bech32m');
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
    });

    it('validates v1 with the maximum 40-byte program', () => {
      // Generated: zero-filled program, valid Bech32m checksum.
      const address =
        'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqm29ccd';
      const result = validateLTC(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Bech32m');
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
    });

    it('validates the witness version 16 boundary (Bech32m)', () => {
      const address = 'ltc1sqqqqfscyl9';
      const result = validateLTC(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Bech32m');
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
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

    it('fails at dispatch on a non-Litecoin Bech32 prefix (bc1)', () => {
      // Dispatch only routes `ltc1...` strings to the Bech32 decoder, so a
      // Bitcoin address never reaches the HRP check.
      expectInvalid(
        'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
        ValidationErrorCodes.UNSUPPORTED_TYPE,
        'Unsupported address format or prefix'
      );
    });

    // A one-character change from the valid `...ec9w` example. Every character
    // is in the Bech32 alphabet, so only the checksum can fail.
    it('fails on invalid checksum', () => {
      expectInvalid(
        'ltc1qv43gel3n5hktls3tl0rpz3qrt98t0pavgaec9x',
        ValidationErrorCodes.INVALID_CHECKSUM,
        'Invalid checksum for'
      );
    });

    // Generated: each string parses far enough for the decoder to name a
    // reason, so none of them may be reported as a checksum failure.
    it.each([
      {
        label: 'shorter than the eight-character minimum',
        address: 'ltc1q',
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'too short',
      },
      {
        label: 'data part shorter than the checksum',
        address: 'ltc1qqqqq',
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'Data too short',
      },
      {
        label: 'character outside the Bech32 alphabet',
        address: 'ltc1qiqqqqq',
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Unknown character',
      },
    ])(
      'reports the decode failure reason: $label',
      ({address, code, message}) => {
        expectInvalid(address, code, message);
      }
    );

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

    // Generated zero-filled v1 programs unless noted. Each has a valid Bech32m
    // checksum, so the program-length rule (or the 90-character cap) rejects it.
    it.each([
      {
        label: 'v1 0-byte program',
        address: 'ltc1pr6sy2c',
        message: '2-40 bytes',
      },
      {
        label: 'v1 1-byte program',
        address: 'ltc1pqqyj3z7m',
        message: '2-40 bytes',
      },
      {
        label: 'v1 41-byte program',
        address:
          'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpyw742',
        message: '2-40 bytes',
      },
      {
        label: 'official v15 41-byte program',
        address:
          'ltc10utujc7h82n098qam35qv4sm4kztue0lh04er7zf6lslcwfmhc92kym83guu06nrvl56g2ekm',
        message: '2-40 bytes',
      },
      {
        label: 'second official v15 41-byte program',
        address:
          'ltc10wqhm0mq4dq3gcckz0vpa00k62awh67cdwymfu6jc2jttg8n8sdwjdy6hst25zf37fcneh0fh',
        message: '2-40 bytes',
      },
      {
        label: 'v1 49-byte program at exactly 90 characters',
        address:
          'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqn4ykey',
        message: '2-40 bytes',
      },
      {
        label: 'v1 50-byte program at 91 characters',
        address:
          'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq8f475',
        message: '90 characters',
      },
      {
        label: 'v1 60-byte program at 107 characters',
        address:
          'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqe7sp3s',
        message: '90 characters',
      },
    ])('fails on v1+ witness program length: $label', ({address, message}) => {
      expectInvalid(address, ValidationErrorCodes.INVALID_LENGTH, message);
    });

    // Generated unless noted: each vector decodes cleanly and reaches one
    // chain-specific branch, so the exact code identifies the branch.
    it.each([
      {
        label: 'crafted HRP starting with ltc1',
        address: 'ltc1x1qqyqszqgpqyqszqgpqyqszqgpqyqszqgp8p2l7d',
        code: ValidationErrorCodes.INVALID_PREFIX,
        message: 'human-readable part',
      },
      {
        label: 'missing witness version',
        address: 'ltc153m7rf',
        code: ValidationErrorCodes.INVALID_FORMAT,
        message: 'Missing witness version',
      },
      {
        label: 'witness version 17',
        address: 'ltc13qqqqd37z6y',
        code: ValidationErrorCodes.INVALID_VERSION,
        message: 'must be 0-16',
      },
      {
        label: 'non-zero witness program padding',
        address: 'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqp9ysmpp',
        code: ValidationErrorCodes.INVALID_FORMAT,
        message: 'non-zero padding',
      },
      {
        label: 'v0 encoded with Bech32m',
        address: 'ltc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq5e5u7z',
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Version 0 must use Bech32',
      },
      {
        label: 'v1 encoded with Bech32',
        address:
          'ltc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqhc79vu',
        code: ValidationErrorCodes.INVALID_ENCODING,
        message: 'Version 1+ must use Bech32m',
      },
    ])('fails on a reached branch: $label', ({address, code, message}) => {
      expectInvalid(address, code, message);
    });
  });

  describe('wrong-network addresses', () => {
    // Litecoin Core `key_io_valid.json` test/regtest vectors. Each checksum is
    // valid, so dispatch is what must reject them.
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
    ])('rejects $label', ({address}) => {
      expectInvalid(
        address,
        ValidationErrorCodes.UNSUPPORTED_TYPE,
        'Unsupported address format or prefix'
      );
    });
  });

  describe('MWEB stealth addresses (unsupported)', () => {
    // Real mainnet MWEB address (Bech32 HRP `ltcmweb`, 66-byte payload). The
    // uppercase form starts with `L`, so without the early guard it is decoded
    // as Base58 and the failure code lies about why it was rejected.
    const MAINNET_MWEB =
      'ltcmweb1qqvc0wyuk2r39ed482htlt5zxcqfzkqps0eev3rlejnrem0n79z2jzq5lhlv79ffu4c3v4au9z3ewks8raaz9f8t04634akevlwfdgkmkkq2cvvue';

    it.each([
      {label: 'mainnet (ltcmweb)', address: MAINNET_MWEB},
      {
        label: 'mainnet uppercase (LTCMWEB)',
        address: MAINNET_MWEB.toUpperCase(),
      },
      {
        label: 'testnet (tmweb)',
        // Generated: zero-filled 66-byte payload, valid Bech32 checksum.
        address:
          'tmweb1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqmhk420',
      },
    ])('rejects $label as unsupported', ({address}) => {
      expectInvalid(
        address,
        ValidationErrorCodes.UNSUPPORTED_TYPE,
        'MWEB stealth addresses are not supported'
      );
    });
  });

  describe('Base58 dispatch precedence', () => {
    // The leading character selects the decoder before the version byte is
    // read, so one defect — a mainnet version byte with a wrong payload length
    // — reports different codes. Pin both sides so a dispatch change cannot
    // silently swap them.
    it.each([
      {
        label: '0x30 with a 1-byte payload and no L/M/3 prefix',
        address: 'QuPQKrhs',
        code: ValidationErrorCodes.UNSUPPORTED_TYPE,
        message: 'Unsupported address format or prefix',
      },
      {
        label: '0x30 with a 5-byte payload behind `3`',
        address: '3hQnq6k2RSauVP',
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'must be 20 bytes',
      },
      {
        label: '0x32 with a 21-byte payload and no L/M/3 prefix',
        address: '2XoTDkGvJj6AHy51drH4SRytxw9rq931vzbs',
        code: ValidationErrorCodes.UNSUPPORTED_TYPE,
        message: 'Unsupported address format or prefix',
      },
      {
        label: '0x32 with a 5-byte payload behind `3`',
        address: '3ovnKgpEZ43dRx',
        code: ValidationErrorCodes.INVALID_LENGTH,
        message: 'must be 20 bytes',
      },
    ])(
      'reports the dispatch-dependent result: $label',
      ({address, code, message}) => {
        expectInvalid(address, code, message);
      }
    );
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

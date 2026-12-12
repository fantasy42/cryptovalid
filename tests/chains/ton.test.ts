import {describe, it, expect} from 'vite-plus/test';

import type {TONAddressType} from '../../src/chains/ton';

import {crc16Ton} from '../../src/utils/crc16';
import {validateTON} from '../../src/chains/ton';
import {ValidationErrorCodes} from '../../src/constants';

// Official user-friendly vectors. The TEP-0002 examples are base64url (they
// contain `_`), so they pin the base64url normalization in `src/chains/ton.ts`.
// TEP-0002 §Specification:
// https://github.com/ton-blockchain/TEPs/blob/master/text/0002-address.md
// docs.ton.org §Encoding: https://docs.ton.org/foundations/addresses/formats
const USER_FRIENDLY_REFERENCE_VECTORS: ReadonlyArray<{
  label: string;
  address: string;
  type: TONAddressType;
}> = [
  {
    label: 'TEP-0002 bounceable',
    address: 'Ef_lZ1T4NCb2mwkme9h2rJfESCE0W34ma9lWp7-_uY3zXDvq',
    type: 'UserFriendly-Bounceable',
  },
  {
    label: 'TEP-0002 non-bounceable',
    address: 'Uf_lZ1T4NCb2mwkme9h2rJfESCE0W34ma9lWp7-_uY3zXGYv',
    type: 'UserFriendly-NonBounceable',
  },
  {
    label: 'docs bounceable',
    address: 'EQDKbjIcfM6ezt8KjKJJLshZJJSqX7XOA4ff-W72r5gqPrHF',
    type: 'UserFriendly-Bounceable',
  },
  {
    label: 'docs non-bounceable',
    address: 'UQDKbjIcfM6ezt8KjKJJLshZJJSqX7XOA4ff-W72r5gqPuwA',
    type: 'UserFriendly-NonBounceable',
  },
  {
    label: 'docs testnet bounceable',
    address: 'kQDKbjIcfM6ezt8KjKJJLshZJJSqX7XOA4ff-W72r5gqPgpP',
    type: 'UserFriendly-Testnet-Bounceable',
  },
  {
    label: 'docs testnet non-bounceable',
    address: '0QDKbjIcfM6ezt8KjKJJLshZJJSqX7XOA4ff-W72r5gqPleK',
    type: 'UserFriendly-Testnet-NonBounceable',
  },
];

describe('validateton', () => {
  describe('positive cases (valid mainnet & testnet)', () => {
    it('validates user-friendly bounceable testnet address', () => {
      const result = validateTON(
        'kQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi47nL'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-Testnet-Bounceable');
        expect(result.address).toBe(
          'kQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi47nL'
        );
      }
    });

    it('validates user-friendly non-bounceable testnet address', () => {
      const result = validateTON(
        '0QAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4-QO'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-Testnet-NonBounceable');
      }
    });

    it('validates user-friendly bounceable mainnet address', () => {
      const result = validateTON(
        'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJB'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-Bounceable');
      }
    });

    it('validates user-friendly bounceable mainnet address (standard base64 variant)', () => {
      const result = validateTON(
        'EQAs9VlT6S776tq3unJcP5Ogsj+ELLunLXuOb1EKcOQi4wJB'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-Bounceable');
      }
    });

    it('validates user-friendly non-bounceable mainnet address', () => {
      const result = validateTON(
        'UQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi41-E'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-NonBounceable');
      }
    });

    it('validates user-friendly non-bounceable mainnet address (standard base64 variant)', () => {
      const result = validateTON(
        'UQAs9VlT6S776tq3unJcP5Ogsj+ELLunLXuOb1EKcOQi41+E'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('UserFriendly-NonBounceable');
      }
    });

    it('validates raw base workchain address', () => {
      const result = validateTON(
        '0:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e3'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Raw');
      }
    });

    it('validates raw masterchain address with negative workchain prefix', () => {
      const result = validateTON(
        '-1:3333333333333333333333333333333333333333333333333333333333333333'
      );
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Raw');
      }
    });

    it('validates raw addresses with uppercase hex and preserves case', () => {
      const address = `0:${'ABCDEF0123456789'.repeat(4)}`;
      const result = validateTON(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Raw');
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
    });

    it('preserves mixed-case raw hex without normalizing it', () => {
      const address = `0:${'AbCdEf0123456789'.repeat(4)}`;
      const result = validateTON(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.address).toBe(address);
        expect(result.original).toBe(address);
      }
    });

    it.each(USER_FRIENDLY_REFERENCE_VECTORS)(
      'validates the official $label vector',
      ({address, type}) => {
        const result = validateTON(address);
        expect(result.isValid).toBe(true);
        if (result.isValid) {
          expect(result.type).toBe(type);
          expect(result.address).toBe(address);
          expect(result.original).toBe(address);
        }
      }
    );
  });

  describe('negative cases (invalid user-friendly vectors)', () => {
    it('fails on unexpected protocol deep link prefixes', () => {
      const result = validateTON(
        'ton://EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJB'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
      }
    });

    it('fails on complex routing transaction transfers strings', () => {
      const result = validateTON(
        'ton://transfer/EQDXDCFLXgiTrjGSNVBuvKPZVYlPn3J_u96xxLas3_yoRWRk'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
      }
    });

    it('fails on user-friendly addresses with illegal lengths', () => {
      const result = validateTON(
        'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJ'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });

    it('fails on invalid arbitrary layout strings containing wildcards', () => {
      const result = validateTON(
        '!@#$%^&*AAAAAAAAAAAAAA AAAAAAAAAA AAAAAAAAAAAA A'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });

    it('fails on a valid-length address with a corrupted checksum', () => {
      const result = validateTON(
        'EQAs9VlT6S776tq3unJcP5Ogsj-ELLunLXuOb1EKcOQi4wJC'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain('checksum');
      }
    });

    it('fails on a user‑friendly address with an unknown tag byte', () => {
      // Manually craft a 36‑byte address with a bogus tag (0x00) and valid CRC.
      // The payload (34 bytes) is all zeros except tag=0x00, then compute CRC.
      const payload = new Uint8Array(34); // tag 0x00, workchain 0, zero hash
      const crc = crc16Ton(payload);
      const raw = new Uint8Array(36);
      raw.set(payload);
      raw.set(crc, 34);
      const badTagAddress = Buffer.from(raw).toString('base64url'); // or base64, both accepted

      const result = validateTON(badTagAddress);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toContain('tag');
      }
    });

    it('rejects the armored Ed25519 public key from TEP-0002', () => {
      // TEP-0002 §Public keys: 48 characters, but tag bytes 0x3E 0xE6.
      const result = validateTON(
        'Pubjns2gp7DGCnEH7EOWeCnb6Lw1akm538YYaz6sdLVHfRB2'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
        expect(result.message).toContain('tag');
      }
    });

    it('rejects the 55-character ADNL address from TEP-0002', () => {
      // TEP-0002 §ADNL address: base32, not a 48-character TON address.
      const result = validateTON(
        'vcqmha5j3ceve35ammfrhqty46rkhi455otydstv66pk2tmf7rl25f3'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });
  });

  describe('negative cases (invalid raw structures)', () => {
    it('fails on truncated or short raw cryptographic hashes (length 63)', () => {
      const result = validateTON(
        '0:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
      }
    });

    it('fails on extremely truncated raw hash contexts (length 62)', () => {
      const result = validateTON(
        '0:2cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
      }
    });

    it('fails if raw addresses hide functional user-friendly addresses inside payload values', () => {
      const result = validateTON(
        '0:EQDXDCFLXgiTrjGSNVBuvKPZVYlPn3J_u96xxLas3_yoRWRk'
      );
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
      }
    });
  });

  describe('raw workchain canonicality', () => {
    // The catalog documents a canonical-decimal check and no numeric range,
    // so acceptance depends on the spelling only, never on float precision.
    it.each(['01', '00', '-0', '007', '-01', '000'])(
      'rejects the non-canonical workchain %s',
      (workchain) => {
        const result = validateTON(`${workchain}:${'ab'.repeat(32)}`);
        expect(result.isValid).toBe(false);
        if (!result.isValid) {
          expect(result.code).toBe(ValidationErrorCodes.INVALID_FORMAT);
          expect(result.message).toBe('Invalid workchain identifier');
        }
      }
    );

    it.each([
      '0',
      '-1',
      '127',
      '2147483647',
      '2147483648',
      '4294967295',
      '-2147483648',
      '-2147483649',
      '10000000000000000000',
      '10000000000000000001',
      '9223372036854775807',
      '1152921504606846976',
    ])('accepts the canonical decimal workchain %s', (workchain) => {
      const address = `${workchain}:${'ab'.repeat(32)}`;
      const result = validateTON(address);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Raw');
        expect(result.address).toBe(address);
      }
    });
  });

  describe('edge cases', () => {
    it('handles unexpected structural formats safely', () => {
      const result1 = validateTON('bitcoin_style_address');
      expect(result1.isValid).toBe(false);
      if (!result1.isValid) {
        expect(result1.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }

      const result2 = validateTON('0x1234567890abcdef1234567890abcdef12345678');
      expect(result2.isValid).toBe(false);
      if (!result2.isValid) {
        expect(result2.code).toBe(ValidationErrorCodes.UNSUPPORTED_TYPE);
      }
    });
  });

  describe('runtime environment failures', () => {
    it('maps a missing atob global to INTERNAL_ERROR', () => {
      // A 48-character user-friendly string always decodes, so the only way
      // the decoder throws is an environment failure. The factory must map
      // that to INTERNAL_ERROR, not to a caller-input error.
      const address = 'EQDKbjIcfM6ezt8KjKJJLshZJJSqX7XOA4ff-W72r5gqPrHF';
      const originalAtob = globalThis.atob;
      Object.defineProperty(globalThis, 'atob', {
        configurable: true,
        value: undefined,
        writable: true,
      });

      try {
        const result = validateTON(address);
        expect(result.isValid).toBe(false);
        if (!result.isValid) {
          expect(result.code).toBe(ValidationErrorCodes.INTERNAL_ERROR);
          expect(result.message).toBe('Internal validation error');
        }
      } finally {
        Object.defineProperty(globalThis, 'atob', {
          configurable: true,
          value: originalAtob,
          writable: true,
        });
      }
    });
  });
});

import type {BitcoinAddressType} from '../../src/chains/btc';
import type {ValidationErrorCode} from '../../src/constants';
import type {BatchItem} from '../../src/types';

import {describe, it, expect} from 'vite-plus/test';

import {validateBTC, validateBTCBatch} from '../../src/chains/btc';
import {ValidationErrorCodes} from '../../src/constants';
import {BTC_ADDRESSES} from '../fixtures/btc';

const {mainnet, invalidBech32, invalidBase58, otherNetworks, unsupported} =
  BTC_ADDRESSES;

interface ValidCase {
  label: string;
  address: string;
  type: BitcoinAddressType;
  /** Canonical address when it differs from the input (for example uppercase Bech32). */
  canonical?: string;
}

interface InvalidCase {
  label: string;
  address: string;
  code: ValidationErrorCode;
  message: string;
}

const validCases: ValidCase[] = [
  {label: 'P2PKH', address: mainnet.p2pkh, type: 'P2PKH'},
  {label: 'P2SH', address: mainnet.p2sh, type: 'P2SH'},
  {
    label: 'P2PKH with leading-zero hash',
    address: mainnet.p2pkhZeroHash,
    type: 'P2PKH',
  },
  {
    label: 'P2WPKH (Bech32 v0, 20-byte program)',
    address: mainnet.p2wpkh,
    type: 'Bech32',
  },
  {
    label: 'P2WSH (Bech32 v0, 32-byte program)',
    address: mainnet.p2wsh,
    type: 'Bech32',
  },
  {
    label: 'P2TR (Bech32m v1, 32-byte program)',
    address: mainnet.p2tr,
    type: 'Bech32m',
  },
  {
    label: 'P2A (Bech32m v1, 2-byte program)',
    address: mainnet.p2a,
    type: 'Bech32m',
  },
  {
    label: 'v16 minimum 2-byte program (uppercase)',
    address: mainnet.witnessV16MinProgram,
    type: 'Bech32m',
    canonical: mainnet.witnessV16MinProgram.toLowerCase(),
  },
  {
    label: 'unknown v2 witness (2-byte program)',
    address: mainnet.witnessV2,
    type: 'Bech32m',
  },
  {
    label: 'v1 maximum 40-byte program',
    address: mainnet.witnessV1MaxProgram,
    type: 'Bech32m',
  },
  {
    label: 'v16 maximum 40-byte program',
    address: mainnet.witnessV16MaxProgram,
    type: 'Bech32m',
  },
];

const invalidBech32Cases: InvalidCase[] = [
  {
    label: 'mixed case',
    address: invalidBech32.mixedCase,
    code: ValidationErrorCodes.MIXED_CASE,
    message: 'Mixed case',
  },
  {
    label: 'bad checksum',
    address: invalidBech32.checksum,
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    message: 'checksum',
  },
  {
    label: 'too short to decode',
    address: invalidBech32.tooShort,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'too short',
  },
  {
    label: 'data part shorter than the checksum',
    address: invalidBech32.dataTooShort,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'Data too short',
  },
  {
    label: 'invalid character in the data part',
    address: invalidBech32.invalidCharacter,
    code: ValidationErrorCodes.INVALID_ENCODING,
    message: 'Unknown character',
  },
  {
    label: 'empty data section',
    address: invalidBech32.emptyData,
    code: ValidationErrorCodes.INVALID_FORMAT,
    message: 'Missing witness version',
  },
  {
    label: 'v0 2-byte program',
    address: invalidBech32.v0Program2,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v0 16-byte program',
    address: invalidBech32.v0Program16,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v0 19-byte program (below 20)',
    address: invalidBech32.v0Program19,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v0 21-byte program (above 20)',
    address: invalidBech32.v0Program21,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v0 31-byte program (below 32)',
    address: invalidBech32.v0Program31,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v0 33-byte program (above 32)',
    address: invalidBech32.v0Program33,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '20 or 32 bytes',
  },
  {
    label: 'v1 empty program',
    address: invalidBech32.v1Program0,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '2-40 bytes',
  },
  {
    label: 'v1 1-byte program',
    address: invalidBech32.v1Program1,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '2-40 bytes',
  },
  {
    label: 'v1 41-byte program (BIP350)',
    address: invalidBech32.v1Program41,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '2-40 bytes',
  },
  {
    label: 'v15 41-byte program (Bitcoin Core)',
    address: invalidBech32.v15Program41,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '2-40 bytes',
  },
  {
    label: '50-byte program at exactly 90 characters',
    address: invalidBech32.v1Program50At90Chars,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '2-40 bytes',
  },
  {
    label: '50-byte program plus padding word at 91 characters',
    address: invalidBech32.v1Program50PlusWordAt91Chars,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '90 characters',
  },
  {
    label: '51-byte program over 90 characters',
    address: invalidBech32.v1Program51Over90Chars,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: '90 characters',
  },
  {
    label: 'witness version 17',
    address: invalidBech32.version17,
    code: ValidationErrorCodes.INVALID_VERSION,
    message: '0-16',
  },
  {
    label: 'v0 encoded with Bech32m',
    address: invalidBech32.v0WithBech32m,
    code: ValidationErrorCodes.INVALID_ENCODING,
    message: 'Version 0 must use Bech32',
  },
  {
    label: 'v1 encoded with Bech32',
    address: invalidBech32.v1WithBech32,
    code: ValidationErrorCodes.INVALID_ENCODING,
    message: 'Version 1+ must use Bech32m',
  },
  {
    label: 'excess zero padding',
    address: invalidBech32.zeroPadding,
    code: ValidationErrorCodes.INVALID_FORMAT,
    message: 'padding',
  },
  {
    label: 'non-zero padding',
    address: invalidBech32.nonZeroPadding,
    code: ValidationErrorCodes.INVALID_FORMAT,
    message: 'padding',
  },
  {
    label: 'crafted HRP starting with bc1',
    address: invalidBech32.craftedHrp,
    code: ValidationErrorCodes.INVALID_PREFIX,
    message: 'human-readable part',
  },
];

const invalidBase58Cases: InvalidCase[] = [
  {
    label: 'checksum mismatch',
    address: invalidBase58.checksum,
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    message: 'Checksum mismatch',
  },
  {
    label: 'P2SH checksum mismatch',
    address: invalidBase58.checksumP2sh,
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    message: 'Checksum mismatch',
  },
  {
    label: 'truncated address',
    address: invalidBase58.truncated,
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    message: 'Checksum mismatch',
  },
  {
    label: 'invalid character',
    address: invalidBase58.invalidCharacter,
    code: ValidationErrorCodes.INVALID_ENCODING,
    message: 'Invalid Base58 encoding',
  },
  {
    label: 'case-changed character',
    address: invalidBase58.caseChanged,
    code: ValidationErrorCodes.INVALID_CHECKSUM,
    message: 'Checksum mismatch',
  },
  {
    label: 'upper-cased Base58',
    address: invalidBase58.uppercase,
    code: ValidationErrorCodes.INVALID_ENCODING,
    message: 'Invalid Base58 encoding',
  },
  {
    label: 'too short',
    address: invalidBase58.tooShort,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'Payload too short',
  },
  {
    label: 'zero-length payload',
    address: invalidBase58.payload0,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: '19-byte payload',
    address: invalidBase58.payload19,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: '21-byte payload',
    address: invalidBase58.payload21,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: 'P2SH 12-byte payload (below 20)',
    address: invalidBase58.p2shPayload12,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: 'P2SH 23-byte payload (above 20)',
    address: invalidBase58.p2shPayload23,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: 'P2SH 31-byte payload (above 20)',
    address: invalidBase58.p2shPayload31,
    code: ValidationErrorCodes.INVALID_LENGTH,
    message: 'must be 20 bytes',
  },
  {
    label: 'unsupported version byte',
    address: invalidBase58.unsupportedVersion,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported Bitcoin address version',
  },
];

const unsupportedCases: InvalidCase[] = [
  {
    label: 'unknown Base58 prefix',
    address: unsupported.randomPrefix,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'version 0x05 Base58 string outside the 3 prefix',
    address: unsupported.p2shPayload21OffPrefix,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'non-address string',
    address: unsupported.nonAddress,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'testnet4 P2PKH',
    address: otherNetworks.testnetP2pkh,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'testnet4 P2SH',
    address: otherNetworks.testnetP2sh,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'signet Bech32',
    address: otherNetworks.testnetBech32,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'regtest Bech32',
    address: otherNetworks.regtestBech32,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
  {
    label: 'Litecoin P2PKH',
    address: otherNetworks.litecoinP2pkh,
    code: ValidationErrorCodes.UNSUPPORTED_TYPE,
    message: 'Unsupported address format or prefix',
  },
];

function expectInvalid(
  address: string,
  code: ValidationErrorCode,
  message: string
): void {
  const result = validateBTC(address);

  expect(result.isValid).toBe(false);
  if (!result.isValid) {
    expect(result.code).toBe(code);
    expect(result.message).toContain(message);
    expect(result.original).toBe(address);
  }
}

describe('validateBTC', () => {
  describe('valid mainnet addresses', () => {
    it.each(validCases)('$label', ({address, type, canonical}) => {
      const result = validateBTC(address);

      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe(type);
        expect(result.address).toBe(canonical ?? address);
        expect(result.original).toBe(address);
      }
    });
  });

  describe('invalid Bech32/Bech32m', () => {
    it.each(invalidBech32Cases)('$label', ({address, code, message}) => {
      expectInvalid(address, code, message);
    });
  });

  describe('invalid Base58Check', () => {
    it.each(invalidBase58Cases)('$label', ({address, code, message}) => {
      expectInvalid(address, code, message);
    });
  });

  describe('unsupported and wrong-network addresses', () => {
    it.each(unsupportedCases)('$label', ({address, code, message}) => {
      expectInvalid(address, code, message);
    });
  });

  describe('canonicalization and trimming', () => {
    it('lowercases Bech32 on success while preserving the original case', () => {
      const upper = mainnet.p2wpkh.toUpperCase();
      const result = validateBTC(`  ${upper}  `);

      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('Bech32');
        expect(result.address).toBe(mainnet.p2wpkh);
        expect(result.original).toBe(upper);
      }
    });

    it('preserves Base58 case and trims surrounding whitespace', () => {
      const result = validateBTC(`  ${mainnet.p2pkh}  `);

      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe('P2PKH');
        expect(result.address).toBe(mainnet.p2pkh);
        expect(result.original).toBe(mainnet.p2pkh);
      }
    });

    it('reports the trimmed input when validation fails', () => {
      const result = validateBTC(`  ${invalidBase58.checksum}  `);

      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.original).toBe(invalidBase58.checksum);
      }
    });
  });

  describe('shared input handling', () => {
    const cases: Array<{
      label: string;
      value: unknown;
      code: ValidationErrorCode;
      message: string;
    }> = [
      {
        label: 'empty string',
        value: '',
        code: ValidationErrorCodes.EMPTY,
        message: 'empty or whitespace',
      },
      {
        label: 'whitespace only',
        value: '   ',
        code: ValidationErrorCodes.EMPTY,
        message: 'empty or whitespace',
      },
      {
        label: 'null',
        value: null,
        code: ValidationErrorCodes.NULL_OR_UNDEFINED,
        message: 'non-empty string',
      },
      {
        label: 'too long',
        value: '1'.repeat(257),
        code: ValidationErrorCodes.TOO_LONG,
        message: '256',
      },
      {
        label: 'control character',
        value: 'bc1q\u0000',
        code: ValidationErrorCodes.INVALID_CHARACTERS,
        message: 'invalid characters',
      },
    ];

    it.each(cases)('$label', ({value, code, message}) => {
      const result = validateBTC(value as string);

      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(code);
        expect(result.message).toContain(message);
      }
    });
  });
});

describe('validateBTCBatch', () => {
  it('keeps order, index, id, trimmed original, and canonical address', () => {
    const upperBech32 = mainnet.p2wpkh.toUpperCase();
    const results = validateBTCBatch([
      `  ${mainnet.p2pkh}  `,
      {address: upperBech32, id: 'witness'},
      {address: invalidBech32.v1Program41, id: 7},
      null as unknown as BatchItem,
    ]);

    expect(results).toHaveLength(4);

    expect(results[0]).toMatchObject({
      isValid: true,
      type: 'P2PKH',
      address: mainnet.p2pkh,
      original: mainnet.p2pkh,
      index: 0,
    });
    expect(results[0].id).toBeUndefined();

    expect(results[1]).toMatchObject({
      isValid: true,
      type: 'Bech32',
      address: mainnet.p2wpkh,
      original: upperBech32,
      index: 1,
      id: 'witness',
    });

    expect(results[2]).toMatchObject({
      isValid: false,
      code: ValidationErrorCodes.INVALID_LENGTH,
      original: invalidBech32.v1Program41,
      index: 2,
      id: 7,
    });

    expect(results[3]).toMatchObject({
      isValid: false,
      code: ValidationErrorCodes.EMPTY,
      original: '',
      index: 3,
    });
    expect(results[3].id).toBeUndefined();
  });

  it('throws TypeError for non-array input', () => {
    expect(() =>
      validateBTCBatch('not-an-array' as unknown as BatchItem[])
    ).toThrow(new TypeError('Expected an array of BatchItem values'));
  });
});

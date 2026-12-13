import {describe, it, expect} from 'vite-plus/test';

import {
  validateBNB,
  validateBNBBatch,
  validateBEP20,
  validateBEP20Batch,
} from '../../src/chains/bnb';
import {
  validateERC20,
  validateERC20Batch,
  validateETH,
  validateETHBatch,
} from '../../src/chains/eth';
import {
  validateMatic,
  validateMaticBatch,
  validatePolygon,
  validatePolygonBatch,
} from '../../src/chains/polygon';
import {
  validateUSDTBEP20,
  validateUSDTBEP20Batch,
} from '../../src/aliases/usdt-bep20';
import {
  validateUSDTERC20,
  validateUSDTERC20Batch,
} from '../../src/aliases/usdt-erc20';
import {ValidationErrorCodes} from '../../src/constants';
import {EVM_ADDRESSES} from '../fixtures/evm';

// Ethereum, BNB, and Polygon share the EIP-55 logic in `src/utils/evm.ts`.
// The exhaustive format/checksum matrix lives in `tests/utils/evm.test.ts`;
// this file pins per-chain wiring, batch behavior, and aliases.

const evmChains = [
  {
    validate: validateETH,
    validateBatch: validateETHBatch,
    label: 'Ethereum',
  },
  {
    validate: validateBNB,
    validateBatch: validateBNBBatch,
    label: 'BNB',
  },
  {
    validate: validatePolygon,
    validateBatch: validatePolygonBatch,
    label: 'Polygon',
  },
];

const evmAliases = [
  {
    alias: validateERC20,
    aliasBatch: validateERC20Batch,
    base: validateETH,
    baseBatch: validateETHBatch,
    label: 'Ethereum',
  },
  {
    alias: validateBEP20,
    aliasBatch: validateBEP20Batch,
    base: validateBNB,
    baseBatch: validateBNBBatch,
    label: 'BNB',
  },
  {
    alias: validateMatic,
    aliasBatch: validateMaticBatch,
    base: validatePolygon,
    baseBatch: validatePolygonBatch,
    label: 'Polygon',
  },
];

describe.each(evmChains)(
  '$label validator (smoke tests)',
  ({validate, validateBatch, label}) => {
    it('returns correct label and normalized address for a valid EIP-55 address', () => {
      const result = validate(EVM_ADDRESSES.valid.checksummed);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.type).toBe(label);
        expect(result.address).toBe(EVM_ADDRESSES.valid.lowercase);
      }
    });

    it('returns the trimmed original with the normalized address', () => {
      const result = validate(`  ${EVM_ADDRESSES.valid.checksummed}  `);
      expect(result.isValid).toBe(true);
      if (result.isValid) {
        expect(result.address).toBe(EVM_ADDRESSES.valid.lowercase);
        expect(result.original).toBe(EVM_ADDRESSES.valid.checksummed);
      }
    });

    it('fails with label in error message when checksum is broken', () => {
      const result = validate(EVM_ADDRESSES.invalid.checksumLetter);
      expect(result.isValid).toBe(false);
      if (!result.isValid) {
        expect(result.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(result.message).toContain(label);
        expect(result.message).toContain('checksum');
      }
    });

    it('fails with label in error messages for length and prefix', () => {
      const short = validate('0x1234');
      expect(short.isValid).toBe(false);
      if (!short.isValid) {
        expect(short.code).toBe(ValidationErrorCodes.INVALID_LENGTH);
        expect(short.message).toContain(label);
      }

      // 42 characters, so the length check passes and the prefix check fails.
      const badPrefix = validate(
        `1x${EVM_ADDRESSES.valid.checksummed.slice(2)}`
      );
      expect(badPrefix.isValid).toBe(false);
      if (!badPrefix.isValid) {
        expect(badPrefix.code).toBe(ValidationErrorCodes.INVALID_PREFIX);
        expect(badPrefix.message).toContain(label);
      }
    });

    it('validates a batch and preserves ids, index, and original', () => {
      const [good, bad] = validateBatch([
        {address: EVM_ADDRESSES.valid.checksummed, id: 'good'},
        {address: EVM_ADDRESSES.invalid.checksumLetter, id: 'bad'},
      ]);

      expect(good.index).toBe(0);
      expect(good.id).toBe('good');
      expect(good.original).toBe(EVM_ADDRESSES.valid.checksummed);
      expect(good.isValid).toBe(true);
      if (good.isValid) {
        expect(good.type).toBe(label);
        expect(good.address).toBe(EVM_ADDRESSES.valid.lowercase);
      }

      expect(bad.index).toBe(1);
      expect(bad.id).toBe('bad');
      expect(bad.original).toBe(EVM_ADDRESSES.invalid.checksumLetter);
      expect(bad.isValid).toBe(false);
      if (!bad.isValid) {
        expect(bad.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
        expect(bad.message).toContain(label);
      }
    });
  }
);

describe('EVM token and network aliases', () => {
  it.each(evmAliases)(
    '$label aliases match their base validator',
    ({alias, aliasBatch, base, baseBatch, label}) => {
      const single = alias(EVM_ADDRESSES.valid.checksummed);
      expect(single.isValid).toBe(true);
      if (single.isValid) expect(single.type).toBe(label);
      expect(single).toEqual(base(EVM_ADDRESSES.valid.checksummed));

      const invalid = alias(EVM_ADDRESSES.invalid.checksumLetter);
      expect(invalid.isValid).toBe(false);
      if (!invalid.isValid) {
        expect(invalid.code).toBe(ValidationErrorCodes.INVALID_CHECKSUM);
      }

      expect(aliasBatch([EVM_ADDRESSES.valid.checksummed])).toEqual(
        baseBatch([EVM_ADDRESSES.valid.checksummed])
      );
    }
  );

  it('USDT wrappers match their base validators', () => {
    expect(validateUSDTERC20(EVM_ADDRESSES.valid.checksummed)).toEqual(
      validateETH(EVM_ADDRESSES.valid.checksummed)
    );
    expect(validateUSDTBEP20(EVM_ADDRESSES.valid.checksummed)).toEqual(
      validateBNB(EVM_ADDRESSES.valid.checksummed)
    );
    expect(validateUSDTERC20Batch([EVM_ADDRESSES.valid.checksummed])).toEqual(
      validateETHBatch([EVM_ADDRESSES.valid.checksummed])
    );
    expect(validateUSDTBEP20Batch([EVM_ADDRESSES.valid.checksummed])).toEqual(
      validateBNBBatch([EVM_ADDRESSES.valid.checksummed])
    );
  });
});

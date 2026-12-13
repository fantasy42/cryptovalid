import {describe, it, expect} from 'vite-plus/test';

import {crc16Ton, crc16xmodem} from '../../src/utils/crc16';

function fromHex(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (byte) =>
    Number.parseInt(byte, 16)
  );
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    ''
  );
}

// Each payload is the first 34 bytes decoded from an official user-friendly
// address and `checksum` is the big-endian CRC16 stored in its last 2 bytes.
// Sources: TEP-0002 §Smart-contract addresses and the `docs.ton.org` address
// examples already exercised in `tests/chains/ton.test.ts`.
const TON_REFERENCE_VECTORS = [
  {
    label: 'TEP-0002 bounceable',
    payload:
      '11ffe56754f83426f69b09267bd876ac97c44821345b7e266bd956a7bfbfb98df35c',
    checksum: '3bea',
  },
  {
    label: 'TEP-0002 non-bounceable',
    payload:
      '51ffe56754f83426f69b09267bd876ac97c44821345b7e266bd956a7bfbfb98df35c',
    checksum: '662f',
  },
  {
    label: 'docs bounceable',
    payload:
      '1100ca6e321c7cce9ecedf0a8ca2492ec8592494aa5fb5ce0387dff96ef6af982a3e',
    checksum: 'b1c5',
  },
  {
    label: 'docs non-bounceable',
    payload:
      '5100ca6e321c7cce9ecedf0a8ca2492ec8592494aa5fb5ce0387dff96ef6af982a3e',
    checksum: 'ec00',
  },
  {
    label: 'docs testnet bounceable',
    payload:
      '9100ca6e321c7cce9ecedf0a8ca2492ec8592494aa5fb5ce0387dff96ef6af982a3e',
    checksum: '0a4f',
  },
  {
    label: 'docs testnet non-bounceable',
    payload:
      'd100ca6e321c7cce9ecedf0a8ca2492ec8592494aa5fb5ce0387dff96ef6af982a3e',
    checksum: '578a',
  },
  {
    label: 'mainnet bounceable example',
    payload:
      '11002cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e3',
    checksum: '0241',
  },
  {
    label: 'testnet bounceable example',
    payload:
      '91002cf55953e92efbeadab7ba725c3f93a0b23f842cbba72d7b8e6f510a70e422e3',
    checksum: 'b9cb',
  },
] as const;

describe('crc16Ton', () => {
  it('returns zero checksum for empty input', () => {
    expect(Array.from(crc16Ton(new Uint8Array(0)))).toEqual([0x00, 0x00]);
  });

  it('matches the XMODEM check value in big-endian order', () => {
    // "123456789" -> CRC16/XMODEM 0x31c3; crc16xmodem returns it little-endian.
    const result = crc16Ton(new TextEncoder().encode('123456789'));
    expect(Array.from(result)).toEqual([0x31, 0xc3]);
  });

  it.each(TON_REFERENCE_VECTORS)(
    'computes the stored checksum for $label',
    ({payload, checksum}) => {
      expect(toHex(crc16Ton(fromHex(payload)))).toBe(checksum);
    }
  );

  it.each(TON_REFERENCE_VECTORS)(
    'is the byte-reversed XMODEM checksum for $label',
    ({payload}) => {
      const payloadBytes = fromHex(payload);
      const ton = crc16Ton(payloadBytes);
      const xmodem = crc16xmodem(payloadBytes);
      expect([ton[0], ton[1]]).toEqual([xmodem[1], xmodem[0]]);
    }
  );

  it('checksums exactly the 34-byte payload, not a zero-padded message', () => {
    // ton-core's bit-feeding loop appends two zero bytes. Combining that pad
    // with the table implementation yields CRC 0xa4d5 (bytes d5 a4) instead of
    // the stored 0xb1c5 (bytes b1 c5) for this official vector.
    const payload = fromHex(
      '1100ca6e321c7cce9ecedf0a8ca2492ec8592494aa5fb5ce0387dff96ef6af982a3e'
    );
    const padded = new Uint8Array(payload.length + 2);
    padded.set(payload);

    expect(toHex(crc16xmodem(padded))).toBe('d5a4');
    expect(toHex(crc16Ton(payload))).toBe('b1c5');
  });
});

describe('crc16xmodem', () => {
  it('matches standard test vector "123456789"', () => {
    const input = new TextEncoder().encode('123456789');
    const result = crc16xmodem(input);
    expect(result[0]).toBe(0xc3);
    expect(result[1]).toBe(0x31);
  });

  it('returns zero checksum for empty payload', () => {
    const result = crc16xmodem(new Uint8Array(0));
    expect(result[0]).toBe(0x00);
    expect(result[1]).toBe(0x00);
  });
});

/**
 * Shared Bitcoin address vectors.
 *
 * Valid mainnet vectors come from BIP173, BIP350, BIP433, or Bitcoin Core's
 * `key_io_valid.json`. Invalid vectors come from BIP350 or Bitcoin Core where
 * noted; the remaining boundary vectors were generated and independently
 * verified and carry a comment.
 */
export const BTC_ADDRESSES = {
  mainnet: {
    /** Genesis-era P2PKH address. */
    p2pkh: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    /** P2SH address using the mainnet version byte 0x05. */
    p2sh: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    /** Generated: Base58Check version 0 with a 20-byte zero hash. */
    p2pkhZeroHash: '1111111111111111111114oLvT2',
    /** BIP173 P2WPKH (v0, 20-byte program). */
    p2wpkh: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
    /** BIP173 P2WSH (v0, 32-byte program). */
    p2wsh: 'bc1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3qccfmv3',
    /** BIP350 taproot (v1, 32-byte program). */
    p2tr: 'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0',
    /** BIP433 P2A (v1, 2-byte program). */
    p2a: 'bc1pfeessrawgf',
    /** Bitcoin Core key_io valid vector: unknown v2, 2-byte program. */
    witnessV2: 'bc1z2rksukkjr8',
    /** BIP350 v16, 2-byte program (minimum), uppercase form. */
    witnessV16MinProgram: 'BC1SW50QGDZ25J',
    /** BIP350 v1, 40-byte program (maximum witness program). */
    witnessV1MaxProgram:
      'bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y',
    /**
     * Generated: v16 with the maximum valid 40-byte program.
     * Encoded with the BIP350 reference encoder.
     */
    witnessV16MaxProgram:
      'bc1sqv8pjfp08fz4qkmxw97g0y5a4zemajw5ml402qqtzcsjcd6zf4vxxmnesj8e4fdsw4st37',
  },

  otherNetworks: {
    /** Bitcoin Core key_io valid vector (testnet4 P2PKH, version 0x6f). */
    testnetP2pkh: 'mzK2FFDEhxqHcmrJw1ysqFkVyhUULo45hZ',
    /** Bitcoin Core key_io valid vector (testnet4 P2SH, version 0xc4). */
    testnetP2sh: '2NC2hEhe28ULKAJkW5MjZ3jtTMJdvXmByvK',
    /** Bitcoin Core key_io valid vector (signet Bech32, HRP `tb`). */
    testnetBech32: 'tb1q3vya2h5435jkugq2few7dmktlrwq4ejmfaw7kr',
    /** Bitcoin Core key_io valid vector (regtest Bech32 HRP `bcrt`). */
    regtestBech32: 'bcrt1qdavt4j2sd7dlhqsavtnfxvzppw6k7qy97tmnu9',
    /** Valid Litecoin P2PKH (version 0x30). */
    litecoinP2pkh: 'LaMZFeV1XdQ6yo8AzdrUHPrgKyfFmMG53b',
  },

  invalidBech32: {
    /** Mixed case is forbidden by BIP173. */
    mixedCase: 'bc1qW508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
    /** BIP173 invalid checksum vector. */
    checksum: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t5',
    /**
     * Shorter than the eight-character minimum Bech32 length. The string is
     * rejected before any checksum comparison, so it reports `INVALID_LENGTH`.
     */
    tooShort: 'bc1q',
    /**
     * Generated: eight characters, but the data part after the separator is
     * only five characters, one short of the six-character checksum. Rejected
     * before any checksum comparison, so it reports `INVALID_LENGTH`.
     * (Every data character is in the Bech32 alphabet, so only the length can
     * fail.)
     */
    dataTooShort: 'bc1qqqqq',
    /**
     * Generated: `b` is outside the Bech32 alphabet. The decoder fails while
     * parsing the data part, before it can compare the checksum, so the string
     * reports `INVALID_ENCODING`.
     */
    invalidCharacter: 'bc1qbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    /** BIP350 invalid vector: empty data section. */
    emptyData: 'bc1gmk9yu',
    /**
     * Generated: v0 with a 2-byte program. Valid Bech32 checksum, invalid
     * because v0 programs must be 20 or 32 bytes.
     */
    v0Program2: 'bc1qqypqks8v5w',
    /** BIP350 invalid vector: v0 with a 16-byte program. */
    v0Program16: 'BC1QR508D6QEJXTDG4Y5R3ZARVARYV98GJ9P',
    /**
     * Generated: v0 with a 19-byte program (one below the 20-byte minimum).
     * Valid Bech32 checksum, invalid because v0 programs must be 20 or 32
     * bytes.
     */
    v0Program19: 'bc1qw46h2at4w46h2at4w46h2at4w46h2ag7tt3jg',
    /**
     * Generated: v0 with a 21-byte program (one above the 20-byte minimum).
     * Valid Bech32 checksum, invalid because v0 programs must be 20 or 32
     * bytes.
     */
    v0Program21: 'bc1qw46h2at4w46h2at4w46h2at4w46h2at4w5dw6xva',
    /**
     * Generated: v0 with a 31-byte program (one below the 32-byte maximum).
     * Valid Bech32 checksum, invalid because v0 programs must be 20 or 32
     * bytes.
     */
    v0Program31: 'bc1qw46h2at4w46h2at4w46h2at4w46h2at4w46h2at4w46h2at4w5na578j',
    /**
     * Generated: v0 with a 33-byte program (one above the 32-byte maximum).
     * Valid Bech32 checksum, invalid because v0 programs must be 20 or 32
     * bytes.
     */
    v0Program33:
      'bc1qw46h2at4w46h2at4w46h2at4w46h2at4w46h2at4w46h2at4w46h2hwyjw8',
    /**
     * Generated: v1 with an empty program. Valid Bech32m checksum, invalid
     * because witness programs must be at least 2 bytes.
     */
    v1Program0: 'bc1pdg93mv',
    /** BIP350 invalid vector: v1 with a 1-byte program. */
    v1Program1: 'bc1pw5dgrnzv',
    /** BIP350 invalid vector: v1 with a 41-byte program. */
    v1Program41:
      'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v8n0nx0muaewav253zgeav',
    /** Bitcoin Core key_io invalid vector: v15 with a 41-byte program. */
    v15Program41:
      'bc10uexgzna2dpfk0vjt35srz6a27ps6m0l89jweznt83n2sqn2fx4hvn9ym5af8wut34sfrqhk3',
    /**
     * Generated: 50-byte program. The string is exactly 90 characters, so it
     * exercises the program-length rule rather than the 90-character limit.
     */
    v1Program50At90Chars:
      'bc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqdx8cyj',
    /**
     * Generated: 50-byte program plus one padding word. The string is 91
     * characters (the minimum over the limit).
     */
    v1Program50PlusWordAt91Chars:
      'bc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqy7geld',
    /**
     * Generated: 51-byte program. The string is 92 characters, so it must be
     * rejected by the 90-character Bech32 limit.
     */
    v1Program51Over90Chars:
      'bc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqlnemrz',
    /**
     * Generated: witness version 17 with a 32-byte program. BIP350 allows only
     * versions 0-16.
     */
    version17: 'bc13qv8pjfp08fz4qkmxw97g0y5a4zemajw5ml402qqtzcsjcd6zf4vqhcj5w9',
    /** BIP350 invalid vector: v0 encoded with Bech32m. */
    v0WithBech32m: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kemeawh',
    /** BIP350 invalid vector: v1 encoded with Bech32. */
    v1WithBech32:
      'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd',
    /** BIP350 invalid vector: excess zero padding. */
    zeroPadding:
      'bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v07qwwzcrf',
    /**
     * Generated: non-zero padding bits in the final 5-bit word. Valid checksum,
     * invalid 5-to-8 bit conversion.
     */
    nonZeroPadding:
      'bc1pqv8pjfp08fz4qkmxw97g0y5a4zemajw5ml402qqtzcsjcd6zf4vpk6urxm',
    /**
     * Generated: valid Bech32 checksum whose HRP is `bc1x`, not `bc`. The
     * string still starts with `bc1`, so it reaches the HRP guard.
     */
    craftedHrp: 'bc1x1qqyqszqgpqyqszqgpqyqszqgpqyqszqgpq3s3e6',
  },

  invalidBase58: {
    /** Last character changed; checksum no longer matches. */
    checksum: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb',
    /** P2SH address with a changed last character; used by router precedence tests. */
    checksumP2sh: '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLz',
    /** Truncated address: decoded data is too short for a valid checksum. */
    truncated: '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf',
    /** '0' is not in the Bitcoin Base58 alphabet. */
    invalidCharacter: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfN0',
    /**
     * One character case-changed (`z` to `Z`). Both characters are valid
     * Base58, but Base58 is case-sensitive, so the checksum no longer matches.
     */
    caseChanged: '1A1ZP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
    /** Upper-cased form; contains `I`, which is not in the Base58 alphabet. */
    uppercase: '1A1ZP1EP5QGEFI2DMPTFTL5SLMV7DIVFNA',
    /** Decodes to fewer than 5 bytes (version + checksum). */
    tooShort: '1',
    /** Valid Base58Check encoding with a zero-length payload. */
    payload0: '1Wh4bh',
    /** Generated: valid Base58Check encoding with a 19-byte payload. */
    payload19: '14fGfVaGSciBSGdYa8VE5fcMkgkkaTUP',
    /** Generated: valid Base58Check encoding with a 21-byte payload. */
    payload21: '12EJMXs39YzxqUbmuaGaPtzuCtghSeYdFP4',
    /**
     * Generated: valid Base58Check with version 0x05 and a 12-byte payload.
     * The encoding starts with `3`, so it reaches the 20-byte length check
     * rather than the top-level prefix reject. 12 is the nearest below-20
     * payload length whose version-0x05 encoding still starts with `3`
     * (19 does not).
     */
    p2shPayload12: '3j4UMok2wTW9zCiQjGxenEz',
    /**
     * Generated: valid Base58Check with version 0x05 and a 23-byte payload.
     * The encoding starts with `3`, so it reaches the 20-byte length check.
     * 23 is the nearest above-20 payload length whose version-0x05 encoding
     * still starts with `3` (21 and 22 do not).
     */
    p2shPayload23: '3yztZepiYZsxsPiq1b9kPXJ5T1vHd3NsCiDbM2',
    /**
     * Generated: valid Base58Check with version 0x05 and a 31-byte payload.
     * The encoding starts with `3`, so it reaches the 20-byte length check.
     * Pairs with `unsupported.p2shPayload21OffPrefix`: the same version byte
     * gets the opposite classification depending on the leading character.
     */
    p2shPayload31: '3ERRv91gDVqYpFQPu8NTQeW5uRZx183iWsGdJTwyPy2iEytoJ',
    /**
     * Generated: valid Base58Check with unsupported version byte 0x06. The
     * encoded string starts with `3`, so it reaches the version check rather
     * than the top-level prefix reject.
     */
    unsupportedVersion: '3R2e7gNMbRpjEZu5DCiLWBH8siHBC8immQ',
  },

  unsupported: {
    /** Valid Base58Check with unsupported version 0x07 and a `4...` prefix. */
    randomPrefix: '4DhpssPJgSi1YU7hCMfYt1BJ334YbgbxiX',
    /**
     * Generated: valid Base58Check with version 0x05 and a 21-byte payload.
     * The encoding starts with `9`, so the prefix gate rejects it as
     * `UNSUPPORTED_TYPE` without reaching the version or 20-byte length
     * checks. Pairs with `invalidBase58.p2shPayload31`.
     */
    p2shPayload21OffPrefix: '9zuvZzutHnzhrJGNq9S6WudWVDxnFMdxijK',
    /** Not an address at all. */
    nonAddress: 'dogecoin_address',
  },
} as const;

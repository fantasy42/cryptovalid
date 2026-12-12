export const REPO_BLOB = 'https://github.com/fantasy42/cryptovalid/blob/master';
export const REPO_TREE = 'https://github.com/fantasy42/cryptovalid/tree/master';

export const OWNERSHIP_NOT_VERIFIED =
  'The address belongs to the intended recipient or entity.';
export const EXISTENCE_NOT_VERIFIED =
  'The address exists on-chain or has any activity.';
export const CHECKSUM_NOT_OWNERSHIP =
  'A valid checksum proves only that the address is well-formed; it does not prove ownership.';
export const ALIAS_NOT_VERIFIED =
  'The token contract, balance, or transfer eligibility is not verified.';

export const SHARED_INPUT_RULES =
  'Input is trimmed; non-strings, empty strings, values over 256 characters, and non-printable ASCII are rejected before format checks.';

export const COMMON_NOT_VERIFIED = [
  OWNERSHIP_NOT_VERIFIED,
  EXISTENCE_NOT_VERIFIED,
] as const;

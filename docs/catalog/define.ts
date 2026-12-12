import type {AliasDoc, ChainDoc, ErrorCodeDoc, RouterDoc} from './types.ts';

export function defineChainDoc<AddressType extends string>(
  doc: ChainDoc<AddressType>
): ChainDoc<AddressType> {
  return doc;
}

export function defineAliasDoc(doc: AliasDoc): AliasDoc {
  return doc;
}

export function defineRouterDoc(doc: RouterDoc): RouterDoc {
  return doc;
}

export function defineErrorCodes(
  codes: readonly ErrorCodeDoc[]
): readonly ErrorCodeDoc[] {
  return codes;
}

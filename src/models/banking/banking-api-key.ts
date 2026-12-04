import { FromSchema } from 'json-schema-to-ts';
import { registerBankingCollection as registerCollection } from './_banking-register';
import { DataType } from '../../types';
import { bankingRef } from './_banking-fields';

/**
 * A secret key a merchant's server uses with the bank's Payments API (`sk_live_…` / `sk_test_…`).
 * Only a hash is kept: the key is shown once when it is made. `keyId` is the public part that
 * finds it. A rolled key keeps working until `expiresAt`, so the business can swap it in.
 */
export const BankingApiKeySchema = () =>
  ({
    type: 'object',
    properties: {
      merchant: bankingRef(DataType.banking_merchant, 'name'),
      name: { type: 'string', maxLength: 80 },
      mode: { type: 'string', enum: ['live', 'test'], description: 'Test keys move no money.' },
      keyId: { type: 'string', readOnly: true, description: 'The public start of the key (sk_live_xxxxxxxx).' },
      hash: { type: 'string', hidden: true, readOnly: true },
      last4: { type: 'string', readOnly: true },
      status: { type: 'string', enum: ['active', 'revoked'], default: 'active' },
      expiresAt: { type: 'string', format: 'date-time', description: 'When a rolled key stops working.' },
      lastUsedAt: { type: 'string', format: 'date-time', readOnly: true },
      createdBy: { type: 'string', readOnly: true },
      revokedAt: { type: 'string', format: 'date-time', readOnly: true },
      revokedBy: { type: 'string', readOnly: true },
    },
    required: ['merchant', 'mode', 'keyId', 'hash', 'status'],
  } as const);
const s = BankingApiKeySchema();
export type BankingApiKeyModel = FromSchema<typeof s>;
registerCollection('Banking API Key', DataType.banking_api_key, BankingApiKeySchema());

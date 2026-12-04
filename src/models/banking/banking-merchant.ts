import { FromSchema } from 'json-schema-to-ts';
import { registerBankingCollection as registerCollection } from './_banking-register';
import { DataType } from '../../types';
import { bankingRef, cents } from './_banking-fields';

/**
 * A business account holder the bank lets take payments on its own website or app (the bank's
 * Payments API). Bank staff switch it on for one account; payments land in that account, less the
 * bank's fee. The business's site talks to the bank with the API keys made for it
 * (banking_api_key) and hears back through its webhook endpoints.
 */
export const BankingMerchantSchema = () =>
  ({
    type: 'object',
    properties: {
      name: { type: 'string', maxLength: 120, description: 'The business name payers see.' },
      statementName: { type: 'string', maxLength: 22, description: 'What shows on the payer’s statement.' },
      website: { type: 'string', maxLength: 300 },
      customer: bankingRef(DataType.customer, 'email', 'The business account holder.'),
      account: bankingRef(DataType.banking_account, 'accountNumber', 'The account payments land in.'),
      currency: { type: 'string', enum: ['USD'], default: 'USD' },
      status: { type: 'string', enum: ['active', 'paused', 'closed'], default: 'active', description: 'Paused or closed: its keys are refused and no payment can start.' },
      feeBps: { type: 'integer', minimum: 0, maximum: 10000, default: 0, description: 'The bank’s fee on each payment, in basis points (250 = 2.5%).' },
      feeFixed: cents('The bank’s fixed fee on each payment.', { minimum: 0 }),
      webhooks: {
        type: 'array',
        description: 'Where the bank tells the business’s server what happened (signed with each endpoint’s own secret).',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            url: { type: 'string', maxLength: 500 },
            events: { type: 'array', items: { type: 'string' }, description: 'Event types sent; empty = all.' },
            mode: { type: 'string', enum: ['live', 'test'] },
            status: { type: 'string', enum: ['active', 'disabled'], default: 'active' },
            secret: { type: 'string', hidden: true, readOnly: true, description: 'Encrypted signing secret.' },
            secretLast4: { type: 'string', readOnly: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
      notes: { type: 'string', maxLength: 2000 },
    },
    required: ['name', 'customer', 'account', 'status'],
  } as const);
const s = BankingMerchantSchema();
export type BankingMerchantModel = FromSchema<typeof s>;
registerCollection('Banking Merchant', DataType.banking_merchant, BankingMerchantSchema());

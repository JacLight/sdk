import { FromSchema } from 'json-schema-to-ts';
import { registerBankingCollection as registerCollection } from './_banking-register';
import { DataType } from '../../types';
import { bankingRef } from './_banking-fields';

/**
 * Something that happened to a merchant's payment or escrow (payment.succeeded, refund.succeeded,
 * escrow.released…), and its delivery to each of the merchant's webhook endpoints. Deliveries are
 * signed and retried on a schedule until the endpoint answers 2xx or the retries run out.
 */
export const BankingMerchantEventSchema = () =>
  ({
    type: 'object',
    properties: {
      reference: { type: 'string', readOnly: true, description: 'evt_…' },
      merchant: bankingRef(DataType.banking_merchant, 'name'),
      type: { type: 'string' },
      livemode: { type: 'boolean' },
      payload: { type: 'object', description: 'The object as the API returns it.' },
      deliveries: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            endpoint: { type: 'string' },
            url: { type: 'string' },
            status: { type: 'string', enum: ['pending', 'succeeded', 'failed'] },
            attempts: { type: 'integer' },
            nextAt: { type: 'string', format: 'date-time' },
            lastAt: { type: 'string', format: 'date-time' },
            responseStatus: { type: 'integer' },
            error: { type: 'string' },
          },
        },
      },
      pending: { type: 'boolean', description: 'A delivery is still due.' },
    },
    required: ['reference', 'merchant', 'type', 'livemode', 'payload'],
  } as const);
const s = BankingMerchantEventSchema();
export type BankingMerchantEventModel = FromSchema<typeof s>;
registerCollection('Banking Merchant Event', DataType.banking_merchant_event, BankingMerchantEventSchema());

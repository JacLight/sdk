import { FromSchema } from 'json-schema-to-ts';
import { registerBankingCollection as registerCollection } from './_banking-register';
import { DataType } from '../../types';
import { bankingRef, cents } from './_banking-fields';

/**
 * One payment a merchant's site asked for through the Payments API. The payer pays it from their
 * own account at this bank on the bank's pay page (`payUrl`); the money lands in the merchant's
 * account less the fee. Test-mode payments move no money.
 */
export const BankingMerchantPaymentSchema = () =>
  ({
    type: 'object',
    properties: {
      reference: { type: 'string', readOnly: true, description: 'pay_… — what the API calls it.' },
      merchant: bankingRef(DataType.banking_merchant, 'name'),
      account: bankingRef(DataType.banking_account, 'accountNumber', 'The merchant account it lands in.'),
      livemode: { type: 'boolean' },
      amount: cents('What the payer pays.', { minimum: 1 }),
      currency: { type: 'string', enum: ['USD'], default: 'USD' },
      description: { type: 'string', maxLength: 500 },
      metadata: { type: 'object', description: 'The merchant’s own keys and values, returned as sent.' },
      payerEmail: { type: 'string', maxLength: 200 },
      successUrl: { type: 'string', maxLength: 1000 },
      cancelUrl: { type: 'string', maxLength: 1000 },
      status: { type: 'string', enum: ['requires_payment', 'processing', 'succeeded', 'failed', 'canceled', 'expired'], default: 'requires_payment' },
      expiresAt: { type: 'string', format: 'date-time' },
      payTokenHash: { type: 'string', hidden: true, readOnly: true },
      payer: bankingRef(DataType.customer, 'email', 'The bank customer who paid.'),
      payerAccount: bankingRef(DataType.banking_account, 'accountNumber'),
      transaction: bankingRef(DataType.banking_transaction, 'reference'),
      fee: { ...cents('The bank’s fee.'), readOnly: true },
      feeTransaction: bankingRef(DataType.banking_transaction, 'reference'),
      net: { ...cents('What the merchant keeps.'), readOnly: true },
      amountRefunded: { ...cents('Refunded so far.'), readOnly: true, default: 0 },
      refunds: {
        type: 'array',
        readOnly: true,
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            amount: cents('Refunded.'),
            reason: { type: 'string' },
            status: { type: 'string', enum: ['succeeded', 'processing', 'failed'] },
            transaction: { type: 'string' },
            failureReason: { type: 'string' },
            by: { type: 'string' },
            at: { type: 'string', format: 'date-time' },
          },
        },
      },
      failureReason: { type: 'string', readOnly: true },
      paidAt: { type: 'string', format: 'date-time', readOnly: true },
      idempotencyKey: { type: 'string', hidden: true, readOnly: true },
      requestHash: { type: 'string', hidden: true, readOnly: true },
      escrow: bankingRef(DataType.banking_escrow, 'reference', 'Held in escrow instead of paid to the merchant at once.'),
      escrowReference: { type: 'string', readOnly: true },
      payAttempts: { type: 'integer', hidden: true, readOnly: true, default: 0 },
    },
    required: ['reference', 'merchant', 'account', 'livemode', 'amount', 'currency', 'status'],
  } as const);
const s = BankingMerchantPaymentSchema();
export type BankingMerchantPaymentModel = FromSchema<typeof s>;
registerCollection('Banking Merchant Payment', DataType.banking_merchant_payment, BankingMerchantPaymentSchema());

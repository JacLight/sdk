import { FromSchema } from 'json-schema-to-ts';
import { registerBankingCollection as registerCollection } from './_banking-register';
import { DataType } from '../../types';
import { bankingRef, cents } from './_banking-fields';

/** What lets a milestone's money go to the payee. */
export const BANKING_ESCROW_CONDITIONS = ['payer_confirms', 'both_confirm', 'agent_approves', 'inspection_period'] as const;

/**
 * Third-party escrow: the bank holds a payer's money and pays it to the payee when each
 * milestone's condition is met. Funding moves the money out of the payer's account into the bank's
 * escrow book, so it no longer depends on the payer's account; release pays the payee from the
 * book, refund pays the payer back. A dispute stops every release until an escrow officer decides
 * (maker-checker `escrow_decision`).
 */
export const BankingEscrowSchema = () =>
  ({
    type: 'object',
    properties: {
      reference: { type: 'string', readOnly: true, description: 'ESC-… — quoted on funding and on every statement line.' },
      title: { type: 'string', maxLength: 160 },
      description: { type: 'string', maxLength: 4000 },
      currency: { type: 'string', enum: ['USD'], default: 'USD' },
      amount: cents('Total held: the sum of the milestones.', { minimum: 1 }),
      payer: bankingRef(DataType.customer, 'email', 'Who pays in (set when it is funded, for an escrow a merchant opened).'),
      payerEmail: { type: 'string', maxLength: 200, description: 'Who the merchant expects to pay.' },
      payerAccount: bankingRef(DataType.banking_account, 'accountNumber', 'Where the money comes from (and goes back to on a refund).'),
      payee: bankingRef(DataType.customer, 'email', 'Who is paid on release.'),
      payeeAccount: bankingRef(DataType.banking_account, 'accountNumber', 'Where released money goes.'),
      merchant: bankingRef(DataType.banking_merchant, 'name', 'Opened by a merchant through the Payments API.'),
      payment: bankingRef(DataType.banking_merchant_payment, 'reference', 'The merchant payment that funded it.'),
      agent: { type: 'string', maxLength: 200, description: 'Email of the person who approves milestones whose condition is agent_approves.' },
      fee: cents('The bank’s escrow fee.', { minimum: 0 }),
      feePaidBy: { type: 'string', enum: ['payer', 'payee', 'split'], default: 'payer' },
      fundBy: { type: 'string', format: 'date-time', description: 'Cancelled when not funded by then.' },
      status: {
        type: 'string',
        enum: ['awaiting_funding', 'funded', 'partially_released', 'released', 'refunded', 'closed', 'disputed', 'cancelled'],
        default: 'awaiting_funding',
      },
      funded: { ...cents('Paid in.'), readOnly: true, default: 0 },
      released: { ...cents('Paid to the payee.'), readOnly: true, default: 0 },
      refunded: { ...cents('Paid back to the payer.'), readOnly: true, default: 0 },
      fundingTransaction: bankingRef(DataType.banking_transaction, 'reference'),
      fundAttempts: { type: 'integer', hidden: true, readOnly: true, default: 0 },
      fundingNote: { type: 'string', readOnly: true, description: 'Why the last funding did not go through, or that it waits on bank review.' },
      fundedAt: { type: 'string', format: 'date-time', readOnly: true },
      milestones: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string', maxLength: 160 },
            amount: cents('Paid when this milestone is released.', { minimum: 1 }),
            condition: { type: 'string', enum: [...BANKING_ESCROW_CONDITIONS] },
            inspectionDays: { type: 'integer', minimum: 0, maximum: 365, description: 'inspection_period: released this many days after the payee marks it delivered, unless disputed.' },
            status: { type: 'string', enum: ['pending', 'delivered', 'released', 'refunded'], default: 'pending' },
            deliveredAt: { type: 'string', format: 'date-time' },
            releaseAt: { type: 'string', format: 'date-time', description: 'inspection_period: when it releases by itself.' },
            payerConfirmedAt: { type: 'string', format: 'date-time' },
            payeeConfirmedAt: { type: 'string', format: 'date-time' },
            agentApprovedAt: { type: 'string', format: 'date-time' },
            agentApprovedBy: { type: 'string' },
            releasedAt: { type: 'string', format: 'date-time' },
            refundedAt: { type: 'string', format: 'date-time' },
            transaction: { type: 'string' },
          },
        },
      },
      dispute: {
        type: 'object',
        properties: {
          raisedBy: { type: 'string', enum: ['payer', 'payee', 'merchant', 'bank'] },
          reason: { type: 'string', maxLength: 4000 },
          raisedAt: { type: 'string', format: 'date-time' },
          decision: { type: 'string', enum: ['release', 'refund', 'split'] },
          payeeAmount: cents('Split: paid to the payee; the rest goes back to the payer.'),
          decidedBy: { type: 'string' },
          decidedAt: { type: 'string', format: 'date-time' },
          note: { type: 'string', maxLength: 4000 },
          approval: { type: 'string', description: 'The maker-checker request (banking_approval).' },
        },
      },
      livemode: { type: 'boolean', default: true },
      idempotencyKey: { type: 'string', hidden: true, readOnly: true },
      history: {
        type: 'array',
        readOnly: true,
        items: { type: 'object', properties: { at: { type: 'string', format: 'date-time' }, by: { type: 'string' }, what: { type: 'string' } } },
      },
    },
    required: ['reference', 'title', 'currency', 'amount', 'payee', 'payeeAccount', 'status', 'milestones'],
  } as const);
const s = BankingEscrowSchema();
export type BankingEscrowModel = FromSchema<typeof s>;
registerCollection('Banking Escrow', DataType.banking_escrow, BankingEscrowSchema());

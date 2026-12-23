import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType } from '../../types';

/** An address no email goes to. Not an unsubscribe: it stops every email. The root org's entries apply to every business. */
export const EmailBlockSchema = () => {
  return {
    type: 'object',
    properties: {
      value: { type: 'string', unique: true, description: 'The address in lowercase, or a whole domain as @example.com' },
      allowedDate: { type: 'string', format: 'date-time', description: 'Set when it was allowed again: it is kept for the record but stops no email' },
      history: {
        type: 'array',
        description: 'Each time it was blocked or allowed again, oldest first',
        items: { type: 'object', properties: { action: { type: 'string', enum: ['blocked', 'allowed'] }, date: { type: 'string', format: 'date-time' }, by: { type: 'string' }, reason: { type: 'string' } } },
      },
      appliesTo: { type: 'string', enum: ['platform', 'organization'], description: 'Root org entries only: the whole platform, or just the root org. Any other business blocks only for itself' },
      reason: { type: 'string', enum: ['bounce', 'complaint', 'manual'], default: 'manual' },
      source: { type: 'string', enum: ['person', 'amazon', 'delivery'], default: 'person', description: 'Added by hand, read from Amazon SES, or from a delivery report' },
      note: { type: 'string' },
      date: { type: 'string', format: 'date-time', description: 'When it was blocked' },
    },
    required: ['value'],
  } as const;
};

const schema = EmailBlockSchema();
export type EmailBlockModel = FromSchema<typeof schema>;

registerCollection('Blocked Email', DataType.email_block, EmailBlockSchema());

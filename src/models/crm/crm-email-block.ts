import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType } from '../../types';

/** An address no email goes to. Not an unsubscribe: it stops every email. The root org's entries apply to every business. */
export const EmailBlockSchema = () => {
  return {
    type: 'object',
    properties: {
      value: { type: 'string', unique: true, description: 'The address in lowercase, or a whole domain as @example.com' },
      reason: { type: 'string', enum: ['bounce', 'complaint', 'manual'], default: 'manual' },
      source: { type: 'string', enum: ['person', 'amazon', 'delivery'], default: 'person', description: 'Added by hand, read from Amazon SES, or from a delivery report' },
      note: { type: 'string' },
      at: { type: 'string', format: 'date-time', description: 'When it was blocked' },
    },
    required: ['value'],
  } as const;
};

const schema = EmailBlockSchema();
export type EmailBlockModel = FromSchema<typeof schema>;

registerCollection('Blocked Email', DataType.email_block, EmailBlockSchema());

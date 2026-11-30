import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { SharedAccountField } from '../_shared-account-fields';
import { DataType, ControlType } from '../../types';
import { FileInfoSchema } from '../file-info';

export const MessageSchema = () => {
  return {
    type: 'object',
    ai: true,
    personalize: true,
    properties: {
      deliveryType: {
        type: 'string',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'json',
          json: [
            'email',
            'sms',
            'facebook',
            'instagram',
            'tiktok',
            'twitter',
            'linkedin',
            'whatsapp',
            'gbp',
            'slack',
            'pinterest',
            'chat',
            'push',
            'notification',
          ],
        },
        default: 'email',
        group: 'name',
      },
      templates: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'collection',
          collection: DataType.messagetemplate,
          label: 'name',
          value: 'name',
        },
        items: {
          type: 'string',
        },
        group: 'name',
      },
      // Set by the server when a template made this message: the business's own (org), the shared
      // org's, or the built-in one (a file, no record) — a message that went out wrong leads to it.
      // WhatsApp: the approved message template (Twilio Content) it was sent with.
      template: {
        type: 'object',
        readOnly: true,
        group: 'name',
        properties: {
          id: { type: 'string', description: 'The template record (empty for a built-in template)' },
          name: { type: 'string' },
          source: { type: 'string', enum: ['org', 'shared', 'built-in'] },
          org: { type: 'string', description: 'The org whose template it is' },
          version: { type: 'number' },
          modifydate: { type: 'string', description: 'When the template was last changed before this message' },
          contentSid: { type: 'string' },
          variables: { type: 'object', description: "Values for the template's {{1}}, {{2}}… keyed '1', '2'…" },
        },
      },
      from: {
        type: 'string',
        group: 'from',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'combo',
        items: {
          type: 'string',
        },
        dataSource: {
          source: 'store',
          value: 'from-accounts',
        },
        rules: [
          {
            operation: 'notIn',
            valueA: ['email', 'whatsapp', 'chat', 'slack', 'push'],
            valueB: '{{deliveryType}}',
            action: 'hide',
          },
        ],
      },
      status: {
        type: 'string',
        default: 'new',
        enum: [
          'new',
          'pending',
          'active',
          'sent',
          'delivered',
          'read',
          'failed',
          'scheduled',
          'draft',
        ],
        'x-control': 'label',
        group: 'from',
        readOnly: true,
      },
      to: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        items: {
          type: 'string',
        },
        dataSource: {
          source: 'function',
          value: 'getMessageRecipients',
          filter: {
            property: 'deliveryTypes',
            operation: 'in',
            value: '{{deliveryType}}',
          },
        },
      },
      subject: {
        type: 'string',
        rules: [
          {
            operation: 'in',
            valueA: ['email'],
            valueB: '{{deliveryType}}',
            action: 'set-property',
            property: [{ key: 'inputRequired', value: true }],
          },
        ],
        watchedPaths: ['deliveryType'],
      },
      html: {
        title: 'Content',
        type: 'string',
        'x-control': 'richtext',
        rules: [
          {
            operation: 'notIn',
            valueA: ['email', 'sitePopup'],
            valueB: '{{deliveryType}}',
            action: 'hide',
          },
        ],
        watchedPaths: ['deliveryType'],
        hideIn: ['table'],
      },
      text: {
        title: 'Content',
        type: 'string',
        'x-control-variant': 'textarea',
        rows: 4,
        displayStyle: 'outlined',
        rules: [
          {
            operation: 'in',
            valueA: ['email', 'site-popup'],
            valueB: '{{deliveryType}}',
            action: 'hide',
          },
        ],
        watchedPaths: ['deliveryType'],
        hideIn: ['table'],
      },
      files: {
        type: 'array',
        title: 'Attachments',
        collapsible: true,
        'x-control': ControlType.file,
        items: FileInfoSchema(),
      },
      // WhatsApp: images, documents, audio or video sent with the message.
      media: {
        type: 'array',
        hideIn: ['table'],
        items: {
          type: 'object',
          properties: {
            url: { type: 'string' },
            contentType: { type: 'string' },
            name: { type: 'string' },
          },
        },
        rules: [
          { operation: 'notIn', valueA: ['whatsapp'], valueB: '{{deliveryType}}', action: 'hide' },
        ],
        watchedPaths: ['deliveryType'],
      },
      // WhatsApp inbound: the sender's WhatsApp profile name.
      profileName: {
        type: 'string',
        hidden: true,
        'x-control': 'label',
      },
      source: {
        type: 'string',
        hidden: true,
        'x-control': 'label',
        group: 'status',
      },
      direction: {
        type: 'string',
        enum: ['inbound', 'outbound'],
        default: 'outbound',
        'x-control': 'label',
        group: 'status',
      },
      type: {
        type: 'string',
        group: 'status',
        hidden: true,
      },
      tries: {
        type: 'number',
        'x-control': 'label',
        hidden: true,
        group: 'status',
      },
      statusHistory: {
        type: 'array',
        hidden: true,
        'x-control': 'label',
        collapsible: true,
        items: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              format: 'date-time',
            },
            status: {
              type: 'string',
            },
            statusText: {
              type: 'string',
            },
          },
        },
      },
      conversationId: {
        type: 'string',
        hidden: true,
      },
      // Email sent: the Message-ID each recipient's email went out with (lowercase, no angle brackets).
      // A reply names one in In-Reply-To / References, which is how it is known as an answer to this email.
      internetMessageIds: {
        type: 'array',
        items: { type: 'string' },
        hidden: true,
      },
      // Email received: the Message-ID of the email it answers (In-Reply-To), and the thread before it (References).
      inReplyTo: {
        type: 'string',
        hidden: true,
      },
      references: {
        type: 'array',
        items: { type: 'string' },
        hidden: true,
      },
      context: {
        type: 'array',
        'x-control': ControlType.table,
        operations: ['pick', 'remove'],
        collapsible: true,
        hidden: true,
        dataSource: {
          source: 'collection',
          collection: DataType.post,
        },
        items: {
          type: 'object',
          properties: {
            datatype: {
              type: 'string',
            },
            id: {
              type: 'string',
            },
            name: {
              type: 'string',
            },
          },
        },
        reference: {
          type: 'string',
          hidden: true,
        },
      },
      // The company account this conversation belongs to, when it is about one.
      ...SharedAccountField(),
    },
  } as const;
};
const ms = MessageSchema();
export type MessageModel = FromSchema<typeof ms>;

registerCollection('Message', DataType.message, MessageSchema());

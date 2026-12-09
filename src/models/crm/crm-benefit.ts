import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType, ControlType } from '../../types';

export const BenefitSchema = () => {
  return {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 2,
        unique: true,
        description: 'Benefit name',
        group: 'general',
      },
      title: {
        type: 'string',
        description: 'Display title',
        group: 'general',
      },
      status: {
        type: 'string',
        enum: ['active', 'inactive'],
        default: 'active',
        group: 'general',
      },
      description: {
        type: 'string',
        'x-control-variant': 'textarea',
      },
      applicationForm: {
        type: 'string',
        description: 'Application form collection for enrollment',
        'x-control': ControlType.selectMany,
        group: 'enrollment',
        dataSource: {
          source: 'collection',
          collection: DataType.collection,
          value: 'name',
          label: 'name',
        },
      },
      requiresApproval: {
        type: 'boolean',
        default: true,
        description: 'Enrollment requires admin approval',
        group: 'enrollment',
      },
      information: {
        type: 'string',
        'x-control': ControlType.richtext,
      },
      legalAgreement: {
        type: 'string',
        description:
          'Legal agreement text customer must accept during enrollment',
        'x-control': ControlType.richtext,
      },
      customerGroups: {
        type: 'array',
        description: 'Customer groups that automatically receive this benefit',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'collection',
          collection: DataType.customer_group,
          value: 'name',
          label: 'name',
        },
        items: { type: 'string' },
        group: 'targeting',
      },
      perks: {
        type: 'object',
        collapsible: true,
        description: 'Benefits/perks included',
        properties: {
          discount: {
            type: 'number',
            minimum: 0,
            description: 'Discount amount',
            group: 'discount',
          },
          discountType: {
            type: 'string',
            enum: ['percentage', 'fixed'],
            default: 'percentage',
            description: 'Type of discount',
            group: 'discount',
          },
          earlyAccess: {
            type: 'boolean',
            default: false,
            description: 'Early access to new products',
            group: 'perks',
          },
          prioritySupport: {
            type: 'boolean',
            default: false,
            description: 'Priority customer support',
            group: 'perks',
          },
          freeShipping: {
            type: 'boolean',
            default: false,
            description: 'Free shipping on all orders',
            group: 'perks',
          },
          freeShippingMinimum: {
            type: 'number',
            description: 'Free shipping on orders over this amount',
            group: 'shipping',
          },
          shippingDiscount: {
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: '% off shipping costs',
            group: 'shipping',
          },
          exclusiveProducts: {
            type: 'array',
            description: 'Access to exclusive products',
            'x-control': ControlType.lookup,
            dataSource: {
              source: 'collection',
              collection: DataType.sf_product,
              value: 'sku',
              label: ['name', 'sku'],
            },
            items: { type: 'string' },
          },
        },
      },
      color: {
        type: 'string',
        'x-control': ControlType.color,
        description: 'Badge color',
        group: 'display',
      },
      icon: {
        type: 'string',
        description: 'Icon name or URL',
        'x-control': ControlType.icon,
        group: 'display',
      },
      showBadge: {
        type: 'boolean',
        default: true,
        description: 'Show benefit badge to customer',
        group: 'display',
      },
      badgeText: {
        type: 'string',
        description: 'Custom badge text',
      },
      notifications: {
        type: 'array',
        collapsible: true,
        items: {
          type: 'object',
          properties: {
            trigger: {
              type: 'string',
              enum: [
                'enrollment_submitted',
                'enrollment_approved',
                'enrollment_rejected',
                'enrollment_deleted',
                'benefit_expiring',
                'benefit_expired',
              ],
              title: 'When',
              'x-control': ControlType.selectMany,
              description: 'When to send notification',
            },
            deliveryType: {
              type: 'string',
              title: 'Send by',
              default: 'email',
              enum: ['email', 'sms'],
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
            },
            // A template from Message Templates — or none, and a simple message written right here.
            template: {
              type: 'string',
              title: 'Message template',
              'x-control': ControlType.lookup,
              description: 'Pick one of your message templates, or leave empty and write the message below.',
              dataSource: {
                source: 'collection',
                collection: DataType.messagetemplate,
                value: 'name',
                label: 'name',
              },
            },
            subject: {
              type: 'string',
              title: 'Subject',
              description: 'Email subject line',
              watchedPaths: ['template', 'deliveryType'],
              rules: [
                { operation: 'isNotEmpty', valueA: '{{template}}', action: 'hide' },
                { operation: 'equal', valueA: '{{deliveryType}}', valueB: 'sms', action: 'hide' },
              ],
            },
            html: {
              type: 'string',
              title: 'Message',
              hideIn: ['table'],
              'x-control': ControlType.richtext,
              personalize: true,
              watchedPaths: ['template', 'deliveryType'],
              rules: [
                { operation: 'isNotEmpty', valueA: '{{template}}', action: 'hide' },
                { operation: 'equal', valueA: '{{deliveryType}}', valueB: 'sms', action: 'hide' },
              ],
            },
            text: {
              type: 'string',
              title: 'Text message',
              hideIn: ['table'],
              'x-control-variant': 'textarea',
              personalize: true,
              watchedPaths: ['template', 'deliveryType'],
              rules: [
                { operation: 'isNotEmpty', valueA: '{{template}}', action: 'hide' },
                { operation: 'notEqual', valueA: '{{deliveryType}}', valueB: 'sms', action: 'hide' },
              ],
            },
          },
        },
      },
      validityPeriod: {
        type: 'object',
        collapsible: true,
        description: 'Benefit validity settings',
        properties: {
          duration: {
            type: 'number',
            description: 'Duration value',
          },
          unit: {
            type: 'string',
            enum: ['days', 'months', 'years', 'unlimited'],
            default: 'unlimited',
            description: 'Duration unit',
          },
          renewable: {
            type: 'boolean',
            default: true,
            description: 'Can be renewed',
          },
        },
      },
      // Marketplace: holders sell on the site once anything is picked in `sells` (each listing carries
      // them as the record's `owner`), less the site's cut, with earnings held for `holdDays`.
      marketplace: {
        type: 'object',
        collapsible: true,
        title: 'Marketplace',
        description: 'Pick what holders may sell and they sell on the site: the site’s cut of each sale, and how long their earnings are held.',
        properties: {
          sells: {
            type: 'array',
            title: 'What they may sell',
            'x-control-variant': 'chip',
            items: {
              type: 'string',
              enum: ['products', 'downloads', 'subscriptions', 'rentals', 'bookings', 'service_points'],
              enumNames: ['Products', 'Downloads', 'Subscriptions', 'Rentals', 'Appointments', 'Service points (seats, rooms, tables)'],
            },
          },
          fee: { type: 'number', minimum: 0, maximum: 100, default: 10, title: 'Site’s cut (%)', description: 'The share of each sale or booking the site keeps.' },
          feeFixed: { type: 'number', minimum: 0, title: 'Plus per sale', description: 'A fixed amount the site keeps from each sale or booking, on top of the percentage.' },
          holdDays: {
            type: 'number',
            minimum: 0,
            default: 7,
            title: 'Days earnings are held',
            description: 'After a sale is paid (or a booking is done), the seller’s share waits this many days before they can withdraw it. A refund in that time takes it back.',
          },
        },
      },
    },
    required: ['name'],
  } as const;
};

const schema = BenefitSchema();
export type BenefitModel = FromSchema<typeof schema>;

registerCollection('Benefit', DataType.benefit, BenefitSchema());

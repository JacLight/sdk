import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { ContactSourcesFields } from './crm-raw-contact';
import { DataType, ControlType } from '../../types';
import { FileInfoSchema } from '../file-info';
import { BusinessLocationField } from '../_location-fields';

export const CustomerSchema = () => {
  return {
    type: 'object',
    properties: {
      // ========== IDENTITY (Important First) ==========
      accountType: {
        type: 'string',
        options: ['subscriber', 'contact', 'customer', 'user-as-customer'],
        group: 'account',
      },
      // Set only by linking an employee to a customer account (Business Made): the person signs
      // in here with their work login's password. The server sets accountType 'user-as-customer' with it.
      employeeId: {
        type: 'string',
        hidden: true,
        readOnly: true,
        description: 'The BusinessMade employee this customer account belongs to (bm_employee.employeeId).',
        hideIn: ['generator'],
      },
      // Optional. Null = company-wide customer (default — they can be served at any venue).
      // Set when this customer is "owned" by a single venue (loyalty / acquired by that venue).
      ...BusinessLocationField(),
      balance: {
        type: 'number',
        default: 0,
        group: 'account',
        hideIn: ['generator'],
      },
      status: {
        type: 'string',
        group: 'account',
      },
      email: {
        type: 'string',
        format: 'email',
        minLength: 3,
        maxLength: 150,
        unique: true,
        group: 'identity',
      },
      username: {
        type: 'string',
        unique: true,
        group: 'identity',
      },
      handle: {
        type: 'string',
        unique: true,
        group: 'identity',
        pattern: '^[a-z0-9_]{3,30}$',
        description: 'Public @handle in the community (lower-case letters, digits, _). Unique in the org; set by the member.',
      },
      phone: {
        type: 'string',
        group: 'identity',
      },
      firstName: {
        type: 'string',
        group: 'fullname',
      },
      middleName: {
        type: 'string',
        group: 'fullname',
      },
      lastName: {
        type: 'string',
        group: 'fullname',
      },
      prefix: {
        type: 'string',
        group: 'name-extra',
      },
      suffix: {
        type: 'string',
        group: 'name-extra',
      },
      // ========== PERSONAL ==========
      title: {
        type: 'string',
        group: 'personal',
      },
      sex: {
        type: 'string',
        group: 'personal',
      },
      birthday: {
        type: 'string',
        group: 'personal',
      },
      language: {
        type: 'string',
        group: 'locale',
      },
      timezone: {
        type: 'string',
        group: 'locale',
      },
      greeting: {
        type: 'string',
      },

      // ========== WORK ==========
      company: {
        type: 'string',
        group: 'work',
      },
      department: {
        type: 'string',
        group: 'work',
        description: 'The department or division within their company or agency.',
      },
      jobTitle: {
        type: 'string',
        group: 'work',
      },
      jobClass: {
        type: 'string',
        group: 'job-detail',
      },
      employeeNumber: {
        type: 'string',
        group: 'job-detail',
      },
      hoursOfOperation: {
        type: 'string',
      },

      // ========== TAX ==========
      // Set through storefront/tax/apply-exemption / remove-exemption. When true,
      // TaxService charges no tax on this customer's orders.
      taxExempt: {
        type: 'boolean',
        default: false,
        group: 'tax',
      },
      taxExemptReason: {
        type: 'string',
        description: 'Why the customer is exempt (reseller, non-profit, government…)',
        group: 'tax',
      },
      taxExemptCertificate: {
        type: 'string',
        description: 'Exemption certificate / permit number on file',
        group: 'tax',
      },

      // ========== ACCOUNT ==========\
      parent: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.customer,
          value: 'sk',
          label: 'name',
        },
        group: 'groups',
      },
      groups: {
        type: 'array',
        'x-control-variant': 'chip',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.customer_group,
          value: 'name',
          label: 'name',
        },
        items: {
          type: 'string',
        },
        group: 'groups',
      },
      lockout: {
        type: 'string',
        default: 'false',
        group: 'lockout',
        hideIn: ['generator'],
      },
      lockoutDate: {
        type: 'string',
        format: 'date-time',
        disabled: true,
        group: 'lockout',
        hideIn: ['generator'],
      },
      passwordPolicy: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.passwordpolicy,
          value: 'sk',
          label: 'name',
        },
        hideIn: ['generator'],
      },
      password: {
        type: 'string',
        'x-control-variant': 'password',
        hidden: true,
        minLength: 8,
        pattern: '^(?=.*[A-Za-z])(?=.*\\d).{8,}$',
        group: 'password',
        hideIn: ['generator'],
      },
      confirmPassword: {
        type: 'string',
        'x-control-variant': 'password',
        hidden: true,
        minLength: 8,
        pattern: '^(?=.*[A-Za-z])(?=.*\\d).{8,}$',
        group: 'password',
        hideIn: ['generator'],
      },
      guestUser: {
        type: 'boolean',
        hidden: true,
        hideIn: ['generator'],
      },

      // ========== LEAD ==========
      leadStatus: {
        type: 'string',
        enum: [
          'in progress',
          'contacted',
          'qualified',
          'attempted',
          'unqualified',
          'converted',
          'closed',
          'other',
        ],
        group: 'lead',
      },
      leadStage: {
        type: 'string',
        enum: [
          'new',
          'lead',
          'marketing-qualified',
          'sales-qualified',
          'opportunity',
          'customer',
          'evangelist',
          'other',
        ],
        group: 'lead',
      },

      // How the contact came to be and who sent them. Set by the server when the contact is made;
      // automations narrow "Contact created" by them.
      source: {
        type: 'string',
        title: 'Made by',
        description: 'How this contact came to be: signup, staff, import, checkout, chat, lead, employee, shared-account, reservation, gift-card …',
        readOnly: true,
        'x-control': 'label',
        group: 'lead',
      },
      referral: {
        type: 'object',
        title: 'Referred by',
        description: 'The affiliate referral the contact signed up with (checked against an active affiliate).',
        readOnly: true,
        hidden: true,
        properties: {
          code: { type: 'string' },
          affiliateId: { type: 'string' },
          affiliate: { type: 'string' },
          program: { type: 'string' },
        },
      },

      // ========== ARRAYS (Full Width - No Group) ==========

      benefits: {
        type: 'array',
        'x-control-variant': 'chip',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.benefit,
          value: 'name',
          label: 'name',
        },
        items: {
          type: 'string',
        },
      },
      address: {
        type: 'array',
        displayStyle: 'table',
        hideIn: ['table'],
        dataSource: {
          source: 'collection',
          collection: DataType.address,
          value: 'sk',
          label: 'name',
        },
        items: {
          type: 'object',
          properties: {
            street1: {
              type: 'string',
            },
            city: {
              type: 'string',
            },
            region: {
              type: 'string',
            },
            zip: {
              type: 'string',
            },
            country: {
              type: 'string',
            },
          },
        },
      },
      phones: {
        type: 'array',
        // Inlined, and deliberately minimal. This is a contact's phone number,
        // not a number the business owns — no carrier account, webhooks, IVR
        // routing, voice config or SMS registration.
        //
        // It used to be `items: PhoneSchema()`, which inlined several hundred
        // lines of that schema into this one and pushed FromSchema past
        // TypeScript's instantiation budget. FromSchema does not error there —
        // it silently yields `unknown`, so CustomerModel lost every property and
        // dozens of call sites stopped type-checking with nothing pointing here.
        items: {
          type: 'object',
          properties: {
            phoneNumber: { type: 'string', description: 'Phone number in E.164 format (e.g., +15551234567)' },
            friendlyName: { type: 'string', description: 'Display name for this number' },
            countryCode: { type: 'string', description: 'ISO country code (e.g., US, CA, GB)' },
            extension: { type: 'string' },
            phoneNumberType: { type: 'string', description: 'local | mobile | landline | toll_free' },
            purpose: { type: 'string', description: 'contact | business | marketing | support | sales' },
            primary: { type: 'boolean', default: false },
            verified: { type: 'boolean', default: false },
          },
        },
      },
      emails: {
        type: 'array',
        hideIn: ['table'],
        items: {
          type: 'object',
          properties: {
            email: { type: 'string', format: 'email' },
            status: { type: 'string', 'x-control': ControlType.label },
            verified: { type: 'boolean', hidden: true },
          },
        },
      },
      subscriptions: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
      social: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
              dataSource: {
                source: 'json',
                json: [
                  'facebook',
                  'twitter',
                  'linkedin',
                  'instagram',
                  'tiktok',
                ],
              },
              group: 'social',
            },
            url: {
              type: 'string',
              group: 'social',
            },
          },
        },
      },
      afflictions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
              dataSource: {
                source: 'json',
                json: ['lead', 'customer', 'company', 'employee'],
              },
              group: 'afflictions',
            },
            description: {
              type: 'string',
              group: 'afflictions',
            },
          },
        },
      },
      projects: {
        collapsible: true,
        type: 'array',
        items: {
          type: 'string',
        },
      },
      reminderQuestion: {
        hideIn: ['table', 'generator'],
        type: 'array',
        items: {
          type: 'object',
          properties: {
            question: {
              type: 'string',
            },
            answer: {
              type: 'string',
            },
          },
        },
      },

      // ========== IMAGES (Full Width - No Group) ==========
      image: FileInfoSchema(),
      logo: FileInfoSchema(),

      // ========== TEXTAREA (Full Width - No Group) ==========
      about: {
        type: 'string',
        'x-control-variant': 'textarea',
      },

      // ========== COLLAPSIBLE OBJECTS ==========
      communityProfile: {
        type: 'object',
        collapsible: true,
        hideIn: ['generator'],
        properties: {
          isPublic: {
            type: 'boolean',
            default: false,
            description: 'Opt-in to be visible in networking features',
          },
          privateAccount: {
            type: 'boolean',
            default: false,
            description: 'Private account: following needs the member\'s approval and only followers see their posts',
          },
          hideFromSearch: {
            type: 'boolean',
            default: false,
            description: 'Leave this member out of people search and suggestions',
          },
          handleChangedAt: { type: 'string', format: 'date-time', hideIn: ['form'] },
          previousHandle: { type: 'string', hideIn: ['form'] },
          previousHandleUntil: { type: 'string', format: 'date-time', hideIn: ['form'] },
          headline: {
            type: 'string',
            maxLength: 150,
            description: 'Short headline e.g. "CEO at Company"',
          },
          bio: {
            type: 'string',
            'x-control-variant': 'textarea',
            maxLength: 1000,
          },
          expertise: {
            type: 'array',
            'x-control-variant': 'chip',
            items: { type: 'string' },
            description: 'Skills/expertise to share',
          },
          interests: {
            type: 'array',
            'x-control-variant': 'chip',
            items: { type: 'string' },
            description: 'Topics interested in learning',
          },
          lookingFor: {
            type: 'array',
            'x-control-variant': 'chip',
            items: { type: 'string' },
            description:
              'What they are looking for (investors, partners, etc.)',
          },
          socialLinks: {
            type: 'object',
            properties: {
              linkedin: { type: 'string', format: 'uri' },
              twitter: { type: 'string' },
              github: { type: 'string' },
              website: { type: 'string', format: 'uri' },
            },
          },
          visibility: {
            type: 'object',
            properties: {
              showEmail: { type: 'boolean', default: false },
              showPhone: { type: 'boolean', default: false },
              showCompany: { type: 'boolean', default: true },
              showLocation: { type: 'boolean', default: true },
            },
          },
          connectionPreferences: {
            type: 'object',
            properties: {
              autoAcceptQrScans: { type: 'boolean', default: false },
              allowMessagesFromNonConnections: {
                type: 'boolean',
                default: false,
              },
              sendReadReceipts: { type: 'boolean', default: true },
            },
          },
        },
      },

      // Where this person's data came from: every import, form, search find and lead that merged into them.
      ...ContactSourcesFields(),

      // ========== HIDDEN/SYSTEM ==========
      audit: {
        type: 'array',
        hidden: true,
        collapsible: true,
        hideIn: ['generator'],
        items: {
          type: 'object',
          properties: {
            lastLogin: {
              type: 'string',
              disabled: true,
              format: 'date-time',
            },
            lastUpdated: {
              type: 'string',
              format: 'date-time',
              disabled: true,
            },
            type: {
              type: 'string',
              enum: [
                'created',
                'updated',
                'deleted',
                'login',
                'failed_login',
                'change_password',
                'reset_password',
              ],
              disabled: true,
            },
            meta: {
              type: 'object',
              hidden: true,
            },
          },
        },
      },
      // Security — two-factor, trusted devices, backup codes — is not here. It
      // lives in one place, the `user_security` record keyed by `userId` +
      // `userType`, for staff and customers alike. A second copy on the account
      // was write-only: nothing read it, and it drifted the moment either side
      // was written alone. See `models/user-security.ts`.
    },
  } as const;
};

const ush = CustomerSchema();
export type CustomerModel = FromSchema<typeof ush>;
registerCollection('Customer', DataType.customer, CustomerSchema());

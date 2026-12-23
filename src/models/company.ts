import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../default-schema';
import { ControlType, DataType } from '../types';
import { FileInfoSchema } from './file-info';
import { AddressSchema } from './crm/crm-address';
import { getCurrencies } from '../data/countries/search';

/**
 * Canonical business identity used by Books, Payroll, CRM, etc. Lives on
 * `company.data.businessProfile`. Saved by the business-made setup wizard.
 */
export const BusinessProfileSchema = () => {
  return {
    type: 'object',
    properties: {
      businessName: { type: 'string', minLength: 1, maxLength: 200 },
      legalName: { type: 'string', maxLength: 200 },
      dba: { type: 'string', maxLength: 200 },
      entityType: {
        type: 'string',
        enum: ['llc', 'c-corp', 's-corp', 'sole-prop', 'partnership', 'nonprofit', 'other'],
      },
      taxId: { type: 'string', maxLength: 64 },
      industry: { type: 'string', maxLength: 100 },
      fiscalYearStart: { type: 'string', pattern: '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' },
      currency: {
        type: 'string',
        // One currency the business reports in (dashboards, books) — a currency code, not a country
        enum: getCurrencies(),
        default: 'USD',
      },
      timezone: { type: 'string', maxLength: 64 },
      logoUrl: { type: 'string' },
      address: AddressSchema(),
      contactEmail: { type: 'string', format: 'email' },
      contactPhone: { type: 'string' },
    },
    required: ['businessName'],
  } as const;
};

const _businessProfile = BusinessProfileSchema();
export type BusinessProfileModel = FromSchema<typeof _businessProfile>;

/**
 * Completion ledger written by the business-made setup engine. Lives on
 * `company.data.setupProgress`. Tracks whether the profile is saved, which
 * scenarios have been applied, and which modules have been configured.
 */
export const SetupProgressSchema = () => {
  return {
    type: 'object',
    properties: {
      profile: {
        type: 'object',
        properties: {
          completedAt: { type: 'string', format: 'date-time' },
          completedBy: { type: 'string' },
        },
      },
      scenarios: {
        type: 'object',
        description: 'Map keyed by scenario id (restaurant, retail, salon, etc.).',
        additionalProperties: {
          type: 'object',
          properties: {
            completedAt: { type: 'string', format: 'date-time' },
            completedBy: { type: 'string' },
            summary: {},
          },
        },
      },
      modules: {
        type: 'object',
        description: 'Map keyed by module id (books, hr, payroll, etc.). `byScenario` set when the module was applied via a scenario bundle.',
        additionalProperties: {
          type: 'object',
          properties: {
            completedAt: { type: 'string', format: 'date-time' },
            completedBy: { type: 'string' },
            byScenario: { type: 'string' },
          },
        },
      },
    },
  } as const;
};

const _businessSetup = SetupProgressSchema();
export type SetupProgressModel = FromSchema<typeof _businessSetup>;

/** Specialised features the platform turns on per org (company.data.features). */
export const ORG_FEATURES = ['marketplace'] as const;
export type OrgFeature = (typeof ORG_FEATURES)[number];

/** Whether an org (its company record or its data) has a specialised feature turned on. */
export const orgHasFeature = (company: any, feature: OrgFeature): boolean => {
  const list = company?.data?.features ?? company?.features;
  return Array.isArray(list) && list.includes(feature);
};

export const CompanySchema = () => {
  return {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        minLength: 3,
        maxLength: 100,
        unique: true,
        transform: 'uri',
      },
      database: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        minLength: 3,
        maxLength: 20,
        unique: true,
      },
      logo: FileInfoSchema(),
      displayName: {
        type: 'string',
        minLength: 3,
        maxLength: 100,
      },
      maxUsers: {
        type: 'number',
      },
      balance: {
        type: 'number',
      },
      spendLimit: {
        type: 'number',
      },
      limits: {
        type: 'number',
      },
      active: {
        type: 'boolean',
      },
      spendRate: {
        type: 'number',
      },
      // Space the company uses, in bytes. Written by the storage measuring job
      // (not built yet); 0 (or absent) until it runs. The plan's storage limit is checked
      // against their sum.
      storageUsedDatabase: {
        type: 'number',
        readOnly: true,
      },
      storageUsedFiles: {
        type: 'number',
        readOnly: true,
      },
      email: {
        type: 'string',
        format: 'email',
      },
      verifiedEmail: {
        type: 'string',
        hidden: true,
      },
      sites: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
      plan: {
        type: 'string',
        dataSource: {
          source: 'json',
          json: [
            { value: 'free', label: 'Free' },
            { value: 'basic', label: 'Basic' },
            { value: 'pro', label: 'Pro' },
            { value: 'team', label: 'Team' },
            { value: 'enterprise', label: 'Enterprise' },
          ],
        },
      },
      nextRenewalDate: {
        type: 'string',
        format: 'date-time',
      },
      planHistory: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            plan: {
              type: 'string',
              group: 'plan',
            },
            startDate: {
              type: 'string',
              format: 'date-time',
              group: 'plan',
            },
            endDate: {
              type: 'string',
              format: 'date-time',
              group: 'plan',
            },
            status: {
              type: 'string',
              enum: [
                'active',
                'expired',
                'cancelled',
                'pending',
                'inactive',
                'future',
              ],
              group: 'plan',
            },
          },
        },
      },
      /**
       * Specialised features the platform turns on for this org (never the org itself): what only
       * some orgs offer. `marketplace` = the site's customers can sell on it (seller benefits,
       * seller pages in My Account, sellers' listings, payouts to sellers).
       */
      features: {
        type: 'array',
        title: 'Org features',
        description: 'Specialised features the platform has turned on for this org.',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        items: { type: 'string', enum: [...ORG_FEATURES] },
      },
      status: {
        type: 'string',
        enum: [
          'trial',
          'active',
          'grace',
          'inactive',
          'suspended',
          'expired',
          'deleted',
        ],
      },
      /** Set when the platform blocked the business: nobody signs in, nothing runs or is sent. Its data is kept. */
      blocked: {
        type: 'object',
        readOnly: true,
        properties: {
          at: { type: 'string', format: 'date-time' },
          by: { type: 'string' },
          reason: { type: 'string' },
        },
      },
      interest: {
        type: 'string',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'json',
          json: [
            { value: 'website', label: 'Website, blog, etc' },
            { value: 'mobile-app', label: 'Mobile App' },
            { value: 'e-commerce', label: 'E-Commerce/POS' },
            { value: 'learning-management', label: 'Learning Management' },
            { value: 'live-chat', label: 'Live Chat & AI Chatbot' },
            { value: 'social-media', label: 'Social Media Management' },
            { value: 'forms', label: 'Forms & Survey' },
            { value: 'crm', label: 'CRM, Sales, Leads & Ticket Support' },
            { value: 'email-marketing', label: 'Email Marketing' },
            { value: 'event-management', label: 'Booking, Event, Reservation' },
            { value: 'project-management', label: 'Project Management' },
            { value: 'analytics', label: 'Analytics & Dashboard' },
            { value: 'creative-studio', label: 'Creative Studio' },
            { value: 'automation', label: 'Process Automation & Workflow' },
          ],
        },
      },
      emailHistory: {
        type: 'array',
        hidden: true,
        items: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            changedAt: { type: 'string', format: 'date-time' },
            changedBy: { type: 'string' },
            reason: { type: 'string' },
          },
        },
      },
      // Service agreements for using shared integrations
      serviceAgreements: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            service: { type: 'string' },
            status: {
              type: 'string',
              enum: ['pending', 'active', 'revoked', 'expired'],
            },
            accepted: { type: 'boolean', default: false },
            acceptedAt: { type: 'string', format: 'date-time' },
            acceptedBy: { type: 'string' },
            revokedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
      /**
       * Open key/value store for the org. Anything a provisioning step produces
       * and needs to remember later, namespaced by whatever produced it — e.g.
       * `meta.twilio = { subAccountSid, parentAccountSid, apiKeySid }`.
       *
       * Identifiers only. Secrets (auth tokens, API secrets) belong in the
       * integration config, never here.
       */
      meta: {
        type: 'object',
        additionalProperties: true,
      },
      // The signup form's address, as the form sent it at signup.
      signupUrl: {
        type: 'string',
        readOnly: true,
      },
      // The affiliate code the org signed up with (the affiliate link's ?ref=).
      affiliate: {
        type: 'string',
        readOnly: true,
      },
      businessProfile: BusinessProfileSchema(),
      setupProgress: SetupProgressSchema(),
    },
  } as const;
};

const dd = CompanySchema();
export type CompanyModel = FromSchema<typeof dd>;

registerCollection('Company', DataType.company, CompanySchema());

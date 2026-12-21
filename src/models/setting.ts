import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../default-schema';
import { DataType, ControlType } from '../types';
import {
  BANKING_CASH_DEFAULTS,
  BANKING_COLLECTIONS_DEFAULTS,
  BANKING_LENDING_DEFAULTS,
  BANKING_REGCC_DEFAULTS,
  BankingApprovalsField,
  BankingEscheatPoliciesField,
} from './banking/_banking-fields';

export const SettingSchema = () => {
  return {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        minLength: 3,
        maxLength: 50,
        unique: true,
        title: 'Setting Name',
        readOnly: true,
        transform: 'uri',
        group: 'settings',
      },
      orgId: {
        type: 'string',
        format: 'email',
        readOnly: true,
        group: 'settings',
      },
      systemEmail: {
        type: 'string',
        format: 'email',
        group: 'system-info',
      },
      systemPhone: {
        type: 'string',
        group: 'system-info',
      },
      systemSmsPhone: {
        type: 'string',
        title: 'Default SMS Number',
        group: 'system-info',
      },
      // Notification email (Email Accounts › Notification email): the ONE address the business's notices
      // (orders, bookings, form copies, mail to its customers) go out from — on its own domain or just one
      // address, verified on Amazon SES for the business, with a verified bounce address. Platform notices
      // never use it.
      noticeEmail: {
        type: 'object',
        title: 'Notification Email',
        group: 'system-info',
        properties: {
          enabled: { type: 'boolean' },
          mode: { type: 'string', enum: ['domain', 'address'], title: 'Send from' },
          domain: { type: 'string', title: 'Domain' },
          fromAddress: { type: 'string', format: 'email', title: 'From address' },
          fromName: { type: 'string', title: 'From name' },
          bounceAddress: { type: 'string', format: 'email', title: 'Bounce address' },
        },
      },
      emails: {
        type: 'array',
        items: {
          type: 'string',
          format: 'email',
        },
        group: 'emails',
      },
      phones: {
        type: 'array',
        items: {
          type: 'string',
        },
        group: 'emails',
      },
      address: getSettingItemSchema(
        DataType.location,
        'address',
        'name',
        undefined,
        { 'data.type': 'address' }
      ),
      domainAccountId: {
        type: 'string',
        readOnly: true,
        group: 'domain',
      },
      domainContactId: {
        type: 'string',
        readOnly: true,
        group: 'domain',
      },
      // Template selection is NOT stored here. A notification resolves its
      // template from the messagetemplate collection itself — by name when the
      // caller asks for one, otherwise by the template's own datatype +
      // variant, falling back to the shipped defaults in
      // src/tools/templates/default-email-templates.ts. To override a mail,
      // clone the shipped template into the org with the same datatype/variant.
      //
      // Gateway selection is NOT stored here either. A config IS the gateway:
      // what it can do comes from its provider (sendEmail, getEmails,
      // sendBulkEmail, addDomain...) and `config.data.priority` picks between
      // several that can do the same thing. Inbound mail syncs from
      // every mailbox config, not one chosen winner. SMS goes out through the
      // provider on the phone record it sends from, and bulk email through the
      // sender account the broadcast names.
      approvalReasons: {
        type: 'object',
        collapsible: 'close',
        title: 'Approval reasons',
        description:
          'The reasons people pick from when they ask for access, and when an approver declines. They can add a detail to any of them.',
        properties: {
          request: {
            type: 'array',
            title: 'Why someone asks',
            items: approvalReasonSchema(),
            default: [
              {
                label: 'Part of my job',
                description: 'My role needs this screen for day-to-day work',
              },
              {
                label: 'Covering for someone',
                description: 'Filling in while a colleague is away',
              },
              {
                label: 'New responsibility',
                description: 'I have been given new duties',
              },
              {
                label: 'One-off task',
                description: 'I need it for a single job, then I am done',
              },
              {
                label: 'Fixing a problem',
                description: 'Something is wrong and I need to look at it',
              },
            ],
          },
          decline: {
            type: 'array',
            title: 'Why a request is declined',
            items: approvalReasonSchema(),
            default: [
              {
                label: 'Not needed for this role',
                description: 'The work can be done without it',
              },
              {
                label: 'Ask your manager first',
                description: 'Your manager should agree before access is given',
              },
              {
                label: 'Someone else will do it',
                description: 'This task belongs to another person or team',
              },
              {
                label: 'Too much access',
                description: 'A narrower role or group fits better',
              },
              {
                label: 'Need more detail',
                description: 'Say what you need it for, then ask again',
              },
            ],
          },
        },
      },
      notificationCopyTo: {
        type: 'object',
        collapsible: 'close',
        properties: {
          order: getNotificationCopySchema(),
          reservation: getNotificationCopySchema(),
          event: getNotificationCopySchema(),
          registration: getNotificationCopySchema(),
        },
      },
      socialMediaSync: {
        type: 'array',
        collapsible: 'close',
        items: {
          type: 'object',
          layout: 'horizontal',
          properties: {
            platform: {
              type: 'string',
              'x-control': ControlType.selectMany,
              enum: [
                'facebook',
                'twitter',
                'linkedin',
                'instagram',
                'youtube',
                'pinterest',
                'tiktok',
                'snapchat',
                'whatsapp',
                'email',
                'sms',
              ],
            },
            accountId: {
              type: 'string',
            },
            sync: {
              type: 'array',
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
              items: {
                type: 'string',
              },
              dataSource: {
                source: 'function',
                json: [
                  'all',
                  'post',
                  'feed',
                  'messages',
                  'reactions',
                  'engagement',
                  'comments',
                  'notifications',
                  'insights',
                  'leads',
                  'ads',
                ],
              },
            },
            config: getSettingItemSchema(DataType.config, ''),
          },
        },
      },

      /**
       * Bank Sync — the org's default policy for syncing connected banks. Every
       * connected bank inherits this; a single bank can override in its own
       * bank_connection.sync. Lives here (not a datatype) so more bank settings
       * can land without a new schema each time.
       */
      scheduling: {
        type: 'object',
        title: 'Staff Scheduling',
        collapsible: 'close',
        group: 'scheduling',
        properties: {
          shiftTemplates: {
            type: 'array',
            title: 'Shift times',
            description:
              'The named time ranges this business actually works — opening, close, brunch, press run. Managers pick one instead of typing times.',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', title: 'Id' },
                name: {
                  type: 'string',
                  title: 'Name',
                  description: 'e.g. Opening, Day, Sundown, Night, Double',
                },
                startTime: {
                  type: 'string',
                  title: 'Start',
                  description: '24h HH:mm',
                },
                endTime: {
                  type: 'string',
                  title: 'End',
                  description:
                    '24h HH:mm. Earlier than start runs past midnight.',
                },
                breakMinutes: {
                  type: 'number',
                  title: 'Unpaid break (min)',
                  default: 0,
                },
                roles: {
                  type: 'array',
                  title: 'Roles',
                  description:
                    'Roles this shift is normally worked by. Empty means any role.',
                  items: { type: 'string' },
                },
                color: { type: 'string', title: 'Colour' },
                subdivisions: {
                  type: 'array',
                  title: 'Sub-divisions',
                  description:
                    'Optional. Break this shift into named parts — Kitchen, Cleaning, Pass — each with the number you are aiming for. A target, not a limit.',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string', title: 'Name' },
                      capacity: {
                        type: 'number',
                        title: 'People wanted',
                        default: 1,
                      },
                    },
                  },
                },
                days: {
                  type: 'array',
                  title: 'Days it runs',
                  description:
                    'One entry per day of the pattern — by weekday when weekly, by cycle day when on a cycle — each with its own hours and headcount.',
                  items: {
                    type: 'object',
                    properties: {
                      day: {
                        type: 'string',
                        enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
                        description: 'Weekly patterns only.',
                      },
                      index: {
                        type: 'number',
                        description:
                          'Cycle patterns only — day 1..N of the cycle.',
                      },
                      startTime: {
                        type: 'string',
                        description: 'Overrides the shift start on this day.',
                      },
                      endTime: {
                        type: 'string',
                        description: 'Overrides the shift end on this day.',
                      },
                      headcount: {
                        type: 'number',
                        description:
                          'How many people this shift needs on this day.',
                      },
                      off: {
                        type: 'boolean',
                        default: false,
                        description: 'This shift does not run on this day.',
                      },
                    },
                  },
                },
                headcount: {
                  type: 'number',
                  title: 'People needed',
                  default: 1,
                  description:
                    'Default headcount when a day does not override it.',
                },
              },
            },
          },
          patternType: {
            type: 'string',
            enum: ['weekly', 'cycle'],
            default: 'weekly',
            title: 'Schedule pattern',
            description:
              'How this business schedules. Weekly is Mon–Sun. A cycle repeats every N days regardless of weekday — a 10, 14 or 30 day rota. Every shift follows it.',
          },
          cycleDays: {
            type: 'number',
            default: 7,
            title: 'Cycle length (days)',
            description:
              'How many days before the pattern repeats. A week is simply a cycle of 7.',
          },
          cycleStart: {
            type: 'string',
            format: 'date',
            title: 'Cycle starts on',
            description:
              'The date day 1 of the cycle falls on. Without it a cycle cannot be placed on a calendar.',
          },
          planningHorizonDays: {
            type: 'number',
            title: 'Plan ahead by',
            default: 7,
            description:
              'How many days a schedule covers. Businesses plan in 3 days, 5 days, a week, a fortnight — this is that length, not a fixed week.',
          },
          planningMode: {
            type: 'string',
            enum: ['fixed', 'rolling'],
            default: 'fixed',
            title: 'How the period moves',
            description:
              'Fixed publishes whole blocks ("the fortnight of the 7th"). Rolling always shows the next N days from today.',
          },
          weekStartsOn: {
            type: 'string',
            enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
            default: 'mon',
            title: 'Period starts on',
            description:
              "The day a fixed period begins. A bar's week does not start on Monday.",
          },
        },
      },
      leave: {
        type: 'object',
        title: 'Time off & leave',
        collapsible: 'close',
        group: 'leave',
        description:
          'Org-wide leave configuration. Per-location overrides live in the `leaveLocations` named entries (keyed by location slug), the same way scheduling does.',
        properties: {
          unit: {
            type: 'string',
            enum: ['days', 'hours'],
            default: 'days',
            title: 'Counted in',
            description:
              "What this business counts leave in. Balances, requests and reports live in this unit — nothing is converted behind anyone's back.",
          },
          leaveYear: {
            type: 'object',
            title: 'Leave year',
            properties: {
              type: {
                type: 'string',
                enum: ['calendar', 'fiscal', 'anniversary'],
                default: 'calendar',
                title: 'Runs',
              },
              fiscalStartMonth: {
                type: 'number',
                minimum: 1,
                maximum: 12,
                title: 'Fiscal year starts (month)',
                description: 'Only for a fiscal leave year. 1 = January.',
              },
            },
          },
          workingDays: {
            type: 'array',
            title: 'Working days',
            description:
              "Days that count as working days by default. A location can override; a person's work schedule overrides both.",
            items: {
              type: 'string',
              enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
            },
            default: ['mon', 'tue', 'wed', 'thu', 'fri'],
          },
          hrUsers: {
            type: 'array',
            title: 'Who is HR',
            description:
              'Emails of the people who are the last step of every approval flow and get setup alerts. The org owner and anyone with Owner / ConfigAdmin are always included.',
            items: { type: 'string' },
          },
          approval: {
            type: 'object',
            title: 'Approval flow',
            properties: {
              baseFlow: {
                type: 'string',
                enum: ['supervisor-hr', 'manager-hr', 'hr'],
                default: 'supervisor-hr',
                title: 'Base flow',
                description:
                  "supervisor-hr: the person's supervisor decides, HR if none or on escalation. manager-hr: the site's manager decides. hr: every request goes straight to HR.",
              },
              escalateAfterDays: {
                type: 'number',
                default: 3,
                title: 'Escalate after (days)',
                description:
                  'Days with no decision before the request moves to the next step of the flow and the employee is told.',
              },
              dailyDigest: {
                type: 'boolean',
                default: true,
                title: 'Daily digest',
                description:
                  'Once a day, tell each approver what is waiting on them.',
              },
            },
          },
          jobLevels: {
            type: 'array',
            title: 'Job levels',
            description:
              'The ladder this org uses (Crew · Senior · Lead · Manager · Director) and which job titles sit on each rung. Entitlement policies target levels, so the ladder is what makes "leave depends on your role" work with the titles HR already uses.',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', title: 'Id' },
                name: { type: 'string', title: 'Name' },
                rank: {
                  type: 'number',
                  title: 'Rank',
                  description: '1 = most junior.',
                },
                titles: {
                  type: 'array',
                  title: 'Job titles on this level',
                  items: { type: 'string' },
                },
              },
            },
          },
          holidaySource: {
            type: 'string',
            enum: ['suggest', 'manual'],
            default: 'suggest',
            title: 'Public holidays',
            description:
              "suggest: propose each year's public holidays per location from its country; the org keeps, drops and renames them freely. manual: enter them by hand.",
          },
        },
      },
      bank: {
        type: 'object',
        title: 'Bank Sync',
        collapsible: 'close',
        group: 'bank',
        properties: {
          enabled: {
            type: 'boolean',
            title: 'Auto-sync',
            default: true,
            description:
              'Master switch for automatic bank syncing across all connected banks.',
          },
          paused: {
            type: 'boolean',
            title: 'Pause all syncing',
            default: false,
            description:
              'Temporarily stop syncing everything without losing the schedule.',
          },
          transactions: {
            type: 'string',
            title: 'Transaction sync',
            enum: ['realtime', '6h', '12h', 'daily', 'manual'],
            default: 'daily',
            description:
              'How often transactions pull in. "realtime" leans on the bank push (webhook); the scheduled sweep is a safety net. "manual" = only when someone clicks Sync.',
          },
          balances: {
            type: 'string',
            title: 'Balance refresh',
            enum: ['onSync', 'daily', 'manual'],
            default: 'daily',
            description:
              'How often live balances refresh. Billed per call, so kept separate from transactions.',
          },
          webhook: {
            type: 'boolean',
            title: 'Honor bank push (webhook)',
            default: true,
            description:
              "React to the aggregator's push notifications for near-real-time updates.",
          },
          applyToNewConnections: {
            type: 'boolean',
            title: 'Apply to new banks',
            default: true,
            description:
              'New connections inherit this policy; each can still override.',
          },
        },
      },

      /**
       * Reward points — how many points make 1.00 when a customer spends them (checkout,
       * the till) or turns them into a gift card. Points are earned from each product's
       * own `points` × quantity on a paid order.
       */
      rewardPoints: {
        type: 'object',
        title: 'Reward points',
        collapsible: 'close',
        group: 'rewardPoints',
        properties: {
          redemptionRate: {
            type: 'number',
            minimum: 1,
            default: 100,
            title: 'Points per 1.00 when spent',
            description:
              'e.g. 100 = 100 points pay 1.00 at checkout, at the till, or as a gift card.',
          },
        },
      },
      // Studio use-case layout (Configuration › Studio layout): the apps put first in the Studio sidebar.
      // `useCase` names an entry of STUDIO_USE_CASES (types/studio-use-cases.ts); `items` are the apps
      // kept for this business (`<sidebar group>/<item>`). Absent or empty = the full menu as it is.
      // `moreApps`: the rest of the sidebar under "More apps" — 'collapsed' (folded, one click opens it;
      // the default) or 'hidden' (not listed; "All apps" at the foot of the sidebar still shows them).
      studioLayout: {
        type: 'object',
        title: 'Studio layout',
        hidden: true,
        properties: {
          useCase: { type: 'string', title: 'Use case' },
          items: { type: 'array', title: 'Apps first in the sidebar', items: { type: 'string' } },
          moreApps: { type: 'string', title: 'Other apps', enum: ['collapsed', 'hidden'], default: 'collapsed' },
        },
      },
      // Added to every message the org sends (Message Templates › Prefix & suffix). Plain text: the server
      // escapes it, keeps its line breaks and links its web addresses; it checks the lengths when it is saved.
      // Quotes (invoices with status `quote`): how long a new one is valid, and how it may be extended.
      quotes: {
        type: 'object',
        title: 'Quotes',
        collapsible: 'close',
        description: 'How long quotes are valid, and how they can be extended.',
        properties: {
          validDays: {
            type: 'number',
            title: 'Valid for (days)',
            description: 'A new quote is valid this many days from its date.',
            minimum: 1,
            maximum: 365,
            default: 30,
          },
          extensionDays: {
            type: 'number',
            title: 'Extension (days)',
            description: 'Extending a quote adds this many days to its valid-until date.',
            minimum: 1,
            maximum: 365,
            default: 30,
          },
          maxExtensions: {
            type: 'number',
            title: 'Extensions allowed',
            description: 'How many times one quote can be extended (0: never).',
            minimum: 0,
            maximum: 10,
            default: 1,
          },
        },
      },
      messageAdditions: {
        type: 'object',
        title: 'Prefix & suffix',
        collapsible: 'close',
        description: 'Text added to every email and SMS this business sends.',
        properties: {
          email: {
            type: 'object',
            properties: {
              subjectPrefix: {
                type: 'string',
                maxLength: 60,
                title: 'Subject prefix',
                description: 'Put before every email subject.',
              },
              subjectSuffix: {
                type: 'string',
                maxLength: 60,
                title: 'Subject suffix',
                description: 'Put after every email subject.',
              },
              before: {
                type: 'string',
                maxLength: 20000,
                title: 'Text before',
                description:
                  'Shown at the top of every email (email-safe HTML, cleaned by the server).',
                'x-control': ControlType.richtext,
              },
              after: {
                type: 'string',
                maxLength: 20000,
                title: 'Text after',
                description:
                  'Shown at the bottom of every email (email-safe HTML, cleaned by the server).',
                'x-control': ControlType.richtext,
              },
            },
          },
          sms: {
            type: 'object',
            properties: {
              before: {
                type: 'string',
                maxLength: 160,
                title: 'Text before',
                description: 'Put before every SMS.',
              },
              after: {
                type: 'string',
                maxLength: 160,
                title: 'Text after',
                description: 'Put after every SMS.',
              },
            },
          },
        },
        group: 'message-additions',
      },
      securitySettings: {
        type: 'object',
        collapsible: 'close',
        properties: {
          passcodeLogin: {
            type: 'boolean',
            group: 'passcodeLogin',
            default: true,
            description:
              'Allow POS passcode login with the BusinessMade employee ID (typed or read from an NFC card)',
          },
          passcodeLoginMode: {
            type: 'string',
            enum: ['passcode', 'instant'],
            default: 'passcode',
            group: 'passcodeLogin',
            description:
              "'passcode' (recommended) = employee ID + 6-digit pin (two-factor). 'instant' = employee ID / card only, no pin (single factor, fastest).",
          },
          signInLinkMinutes: {
            type: 'number',
            default: 15,
            group: 'passcodeLogin',
            minimum: 5,
            maximum: 10080,
            title: 'Sign-in link lifetime (minutes)',
            description: 'How long an emailed or texted sign-in link works. 15 minutes unless changed; from 5 minutes to 7 days (10080).',
          },
          enableTwoFactorForUsers: {
            type: 'boolean',
            default: false,
            description: 'Require 2FA for every user in this organisation',
            notes:
              'Off does not mean nobody has it — anyone can still turn 2FA on for their own account.',
            group: '2fa',
          },
          enableTwoFactorForCustomers: {
            type: 'boolean',
            default: false,
            description: 'Require 2FA for every customer in this organisation',
            notes:
              'Off does not mean nobody has it — a customer can still turn 2FA on for their own account.',
            group: '2fa',
          },
          twoFactorMethods: {
            type: 'object',
            properties: {
              email: {
                type: 'boolean',
                group: '2fa',
                default: true,
                description: 'Enable email as a 2FA method',
              },
              authenticator: {
                type: 'boolean',
                group: '2fa',
                default: true,
                description: 'Enable authenticator app as a 2FA method',
              },
              sms: {
                type: 'boolean',
                group: '2fa',
                default: false,
                description: 'Enable SMS as a 2FA method (may incur additional costs)',
              },
            },
            description: 'Available 2FA methods. SMS incurs additional costs.',
          },
          enableNewDeviceAuthentication: {
            type: 'boolean',
            default: false,
            description:
              'Require verification when logging in from new device (password login only)',
            group: 'newdevice',
          },
          alertOnNewDeviceLogin: {
            type: 'boolean',
            default: false,
            description: 'Send email alert when login from new device',
            group: 'newdevice',
          },
          deviceTrustDays: {
            type: 'number',
            default: 30,
            description: 'Days to remember trusted devices',
            group: 'newdevice',
          },
        },
      },
      comments: {
        // Business-wide comment settings (every site): who and what is blocked. Each site's own rules are site.comments.
        type: 'object',
        collapsible: 'close',
        title: 'Comments',
        properties: {
          blockedWords: {
            type: 'array',
            items: { type: 'string' },
            title: 'Blocked words',
          },
          blockedWordsAction: {
            type: 'string',
            enum: ['review', 'reject'],
            default: 'review',
            title: 'A comment with a blocked word',
            description:
              'review: it waits for a person; reject: it is rejected as spam',
          },
          blockedPeople: {
            type: 'array',
            items: { type: 'string' },
            title: 'Blocked people',
            description:
              'Emails, @domains or logins whose comments are rejected as spam on every site',
          },
        },
      },
      /**
       * How payroll is paid — kept on the payroll direct-deposit setting record
       * (`name: payroll_ach_config`, beside its NACHA originator fields). Pay
       * stays gated on the run's approval; this only picks how the approved net
       * pay leaves: the offline bank file (default), Stripe Treasury ACH, or
       * Plaid Transfer. Anyone the provider can't pay falls back to the bank
       * file or a check.
       */
      payrollPayout: {
        type: 'object',
        title: 'How payroll is paid',
        hidden: true,
        collapsible: 'close',
        group: 'payroll',
        properties: {
          payoutProvider: {
            type: 'string',
            title: 'How payroll is paid',
            enum: ['bank_file', 'stripe_ach', 'plaid_transfer'],
            default: 'bank_file',
            description:
              'bank_file: download a NACHA file and upload it to your bank (checks and cash as before). stripe_ach: send each deposit from your Stripe Treasury financial account. plaid_transfer: send each deposit through Plaid Transfer, funded from your linked business checking account.',
          },
          stripeFinancialAccountId: {
            type: 'string',
            title: 'Stripe financial account',
            description:
              'The Stripe Treasury financial account (fa_…) payroll is sent from — chosen from the list Stripe returns, never typed.',
          },
          stripeFinancialAccountName: { type: 'string', readOnly: true },
          plaidFundingAccountId: {
            type: 'string',
            title: 'Plaid funding account',
            description:
              'The business checking account (a bank_account linked through the Plaid bank feed) that funds Plaid Transfer payouts.',
            dataSource: {
              source: 'collection',
              collection: DataType.bank_account,
              value: 'sk',
              label: 'name',
              filter: { 'data.source': 'plaid' },
            },
          },
          plaidFundingAccountName: { type: 'string', readOnly: true },
        },
      },

      /**
       * Stowbo Config — the storage marketplace's own numbers, set by the platform
       * operator from the console and applied live. Every Stowbo money rule reads
       * from here; the deployment's env values are only the defaults.
       */
      stowbo: {
        type: 'object',
        title: 'Stowbo Config',
        hidden: true,
        collapsible: 'close',
        group: 'stowbo',
        properties: {
          takeRate: {
            type: 'number',
            title: 'Take rate (%)',
            description:
              "The platform's share of what a host earns on a booking, in percent (1 = 1%). Taken at settle on the earnable amount: the bill minus tax and minus platform fee lines. A booking already settled keeps the rate it was settled at.",
            minimum: 0,
            maximum: 100,
            default: 1,
          },
          minPayout: {
            type: 'number',
            title: 'Minimum payout',
            description:
              'The floor a host cannot request a payout below. A host who sets their own higher minimum keeps it.',
            minimum: 0,
            default: 0,
          },
          gateway: {
            type: 'string',
            title: 'Payment gateway',
            description:
              'Where card payments, authorisations and refunds are taken.',
            enum: ['stripe', 'paypal', 'authorize'],
            default: 'stripe',
          },
          holdTtlMinutes: {
            type: 'number',
            title: 'Hold on a cart (minutes)',
            description:
              'How long a checkout keeps a space held before it is released back to the calendar.',
            minimum: 1,
            maximum: 1440,
            default: 15,
          },
          appUrl: {
            type: 'string',
            title: 'Customer app URL',
            description:
              'Where booking links, pay links, pickup passes and receipts point (with scheme, e.g. https://stowbo.com). The one place this is set; leave empty to use the deployment default.',
          },
          site: {
            type: 'string',
            title: 'Stowbo site',
            description:
              'The site the marketplace runs on. Setup creates one named "stowbo" if none exists; change it only to move Stowbo onto another site.',
            'x-control': ControlType.selectSingle,
            dataSource: {
              source: 'collection',
              collection: DataType.site,
              value: 'name',
              label: 'title',
            },
          },
        },
      },
      /**
       * Banking Config — the bank's identity and operating rules, set by the bank operator and
       * applied live. Rails need the sponsor bank's or processor's own credentials, which stay in
       * secrets; only what is not secret is here.
       */
      banking: {
        type: 'object',
        title: 'Banking Config',
        hidden: true,
        collapsible: 'close',
        group: 'banking',
        properties: {
          bankName: {
            type: 'string',
            title: 'Bank name',
            description: 'As customers see it on statements and disclosures.',
          },
          sponsorBank: {
            type: 'string',
            title: 'Sponsor bank',
            description:
              'The chartered bank that holds the deposits ("Banking services provided by …, Member FDIC").',
          },
          routingNumber: {
            type: 'string',
            pattern: '^[0-9]{9}$',
            title: 'Routing number',
            description: 'The routing number on every account.',
          },
          accountNumberPrefix: {
            type: 'string',
            pattern: '^[0-9]{0,6}$',
            description: 'Digits every new account number starts with.',
          },
          timezone: {
            type: 'string',
            default: 'America/New_York',
            description:
              'The bank’s business day — cutoffs, statement dates and interest days run on it.',
          },
          payPageUrl: {
            type: 'string',
            format: 'uri',
            title: 'Pay page',
            description:
              'The page on the bank’s customer site where a customer pays a business or funds an escrow. Merchant payments link here with ?payment=<id>&token=<token>.',
          },
          ach: {
            type: 'object',
            title: 'ACH',
            properties: {
              originatorId: {
                type: 'string',
                title: 'Company ID',
                description:
                  'The 10-character ID on outgoing ACH (Immediate Origin / Company Identification).',
              },
              originatorName: {
                type: 'string',
                title: 'Company name',
                maxLength: 16,
              },
              cutoffs: {
                type: 'array',
                items: { type: 'string', pattern: '^[0-2][0-9]:[0-5][0-9]$' },
                description:
                  'Times of day (bank time) a file goes out. Same-day ACH needs one before 14:45.',
              },
              incomingHoldDays: {
                type: 'integer',
                minimum: 0,
                default: 0,
                description:
                  'Business days an incoming ACH credit stays held before it is available.',
              },
            },
          },
          wire: {
            type: 'object',
            title: 'Wires',
            properties: {
              cutoff: {
                type: 'string',
                pattern: '^[0-2][0-9]:[0-5][0-9]$',
                default: '17:00',
              },
            },
          },
          checkHoldDays: {
            type: 'integer',
            minimum: 0,
            default: 2,
            description:
              'Business days a deposited check is held (Reg CC allows more for large or new-account deposits).',
          },
          dormantAfterDays: {
            type: 'integer',
            minimum: 30,
            default: 365,
            description:
              'An account with no customer activity this long becomes dormant.',
          },
          disputeDecideDays: {
            type: 'integer',
            minimum: 1,
            default: 10,
            description:
              'Business days to decide a dispute or give provisional credit (Reg E).',
          },
          disputeResolveDays: { type: 'integer', minimum: 1, default: 45 },
          approvals: BankingApprovalsField(),
          customerVerification: {
            type: 'object',
            properties: {
              money: {
                type: 'string',
                enum: ['off', 'authenticator'],
                default: 'off',
              },
            },
          },
          autopay: {
            type: ['object', 'null'],
            description:
              'Unavailable unless a bank reviewer supplies its authorization form and explicit restricted policy.',
            properties: {
              authorizationForm: { type: 'string' },
              version: { type: 'string' },
              amount: { type: 'string', enum: ['scheduled_remaining'] },
              date: { type: 'string', enum: ['calendar_due_date'] },
              maximum: { type: 'integer', minimum: 1 },
              failure: { type: 'string', enum: ['pause'] },
              adminReview: { type: 'boolean' },
              reviewed: { type: 'boolean', title: 'Bank policy reviewed' },
              reviewedBy: { type: 'string', readOnly: true },
              reviewedAt: {
                type: 'string',
                format: 'date-time',
                readOnly: true,
              },
            },
          },
          escheat: BankingEscheatPoliciesField(),
          cash: {
            type: 'object',
            title: 'Cash and BSA',
            collapsible: true,
            properties: {
              ctrThreshold: {
                type: 'integer',
                minimum: 1,
                default: BANKING_CASH_DEFAULTS.ctrThreshold,
                description:
                  'A person’s cash in, or out, above this in one business day needs a CTR. In cents (31 CFR 1010.311).',
              },
              milMin: {
                type: 'integer',
                minimum: 1,
                default: BANKING_CASH_DEFAULTS.milMin,
                description:
                  'Currency purchases of official checks or money orders from this amount go on the Monetary Instrument Log. In cents.',
              },
              milMax: {
                type: 'integer',
                minimum: 1,
                default: BANKING_CASH_DEFAULTS.milMax,
                description: 'Up to and including this amount. In cents.',
              },
              drawerMinimum: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.drawerMinimum,
                description: 'A till’s least cash when it sets none. In cents.',
              },
              drawerMaximum: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.drawerMaximum,
                description: 'A till’s most cash when it sets none. In cents.',
              },
              overShortTolerance: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.overShortTolerance,
                description:
                  'A balancing difference above this needs a head teller’s sign-off. In cents.',
              },
              cashOutLimit: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.cashOutLimit,
                description:
                  'A teller pays out more cash than this in one transaction only with a supervisor’s override. In cents.',
              },
              checkCashingFee: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.checkCashingFee,
                description:
                  'Fee to cash a check for someone who is not a customer. In cents; 0 for none.',
              },
              officialCheckFee: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.officialCheckFee,
                description:
                  'Fee for a cashier’s or teller’s check. In cents; 0 for none.',
              },
              moneyOrderFee: {
                type: 'integer',
                minimum: 0,
                default: BANKING_CASH_DEFAULTS.moneyOrderFee,
                description: 'Fee for a money order. In cents; 0 for none.',
              },
            },
          },
          regcc: {
            type: 'object',
            title: 'Funds availability (Reg CC)',
            collapsible: true,
            description:
              'The Reg CC dollar figures in force from effectiveFrom (12 CFR 229.11; next adjustment July 1, 2030).',
            properties: {
              effectiveFrom: {
                type: 'string',
                format: 'date',
                default: BANKING_REGCC_DEFAULTS.effectiveFrom,
              },
              nextDayAmount: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.nextDayAmount,
                description:
                  'Of other checks deposited in a day, this much is available the next business day. In cents.',
              },
              largeDeposit: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.largeDeposit,
                description:
                  'Check deposits above this in a day may get a large-deposit hold on the excess; also the new-account and repeated-overdraft figure. In cents.',
              },
              cashWithdrawal: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.cashWithdrawal,
                description:
                  'Released for cash withdrawal by 5 pm on the availability day. In cents.',
              },
              newAccountDays: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.newAccountDays,
                description: 'An account is new for this many calendar days.',
              },
              depositCutoff: {
                type: 'string',
                pattern: '^[0-2][0-9]:[0-5][0-9]$',
                default: BANKING_REGCC_DEFAULTS.depositCutoff,
                description:
                  'Teller deposits after this time (bank time) count on the next banking day. Not before 14:00 (229.19(a)(5)).',
              },
              newAccountHoldDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_REGCC_DEFAULTS.newAccountHoldDays,
                description:
                  'New account: checks past the first large-deposit amount are available by this business day after deposit (229.13(a)).',
              },
              exceptionExtraDays: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.exceptionExtraDays,
                description:
                  'Business days an exception hold adds to a check’s normal availability (229.13(h) safe harbor: 5).',
              },
              onUsExtraDays: {
                type: 'integer',
                minimum: 0,
                default: BANKING_REGCC_DEFAULTS.onUsExtraDays,
                description:
                  'Business days an exception hold adds to an on-us check (safe harbor: 1).',
              },
              overdraftDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_REGCC_DEFAULTS.overdraftDays,
                description:
                  'Repeated overdrafts: overdrawn on this many banking days in the look-back (229.13(d)).',
              },
              overdraftLargeDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_REGCC_DEFAULTS.overdraftLargeDays,
                description:
                  '…or on this many banking days by the large-deposit amount or more.',
              },
              overdraftLookbackMonths: {
                type: 'integer',
                minimum: 1,
                default: BANKING_REGCC_DEFAULTS.overdraftLookbackMonths,
                description: 'Months looked back for repeated overdrafts.',
              },
            },
          },
          lending: {
            type: 'object',
            title: 'Lending',
            collapsible: true,
            properties: {
              lateFeeGraceDays: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.lateFeeGraceDays,
                description:
                  'Days after a due date before a late fee, when the product sets none.',
              },
              nonaccrualDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_LENDING_DEFAULTS.nonaccrualDays,
                description:
                  'Days past due when a loan stops accruing interest.',
              },
              chargeOffDaysClosedEnd: {
                type: 'integer',
                minimum: 1,
                default: BANKING_LENDING_DEFAULTS.chargeOffDaysClosedEnd,
                description:
                  'Days past due when a closed-end loan is charged off (FFIEC retail policy).',
              },
              chargeOffDaysOpenEnd: {
                type: 'integer',
                minimum: 1,
                default: BANKING_LENDING_DEFAULTS.chargeOffDaysOpenEnd,
                description:
                  'Days past due when a line of credit is charged off.',
              },
              regBNoticeDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_LENDING_DEFAULTS.regBNoticeDays,
                description:
                  'Days from a complete application to the notice of action (Reg B 1002.9).',
              },
              counterofferNoticeDays: {
                type: 'integer',
                minimum: 1,
                default: BANKING_LENDING_DEFAULTS.counterofferNoticeDays,
                description:
                  'Days after a counteroffer not taken to send the adverse-action notice.',
              },
              capitalAndSurplus: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.capitalAndSurplus,
                description:
                  'Capital and unimpaired surplus, from the latest Call Report. In cents (Reg O thresholds).',
              },
              capitalAsOf: {
                type: 'string',
                format: 'date',
                description: 'The quarter-end the capital figure is from.',
              },
              insiderBoardMinimum: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.insiderBoardMinimum,
                description:
                  'Reg O 215.4(b): an insider’s credit above the greater of this and the share of capital below needs the board’s prior approval. In cents.',
              },
              insiderBoardPercentBps: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.insiderBoardPercentBps,
                description:
                  'Share of capital and surplus, in basis points (500 = 5%).',
              },
              insiderBoardAlways: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.insiderBoardAlways,
                description:
                  'Above this an insider’s credit always needs board approval. In cents.',
              },
              insiders: {
                type: 'array',
                title: 'Insiders (Reg O)',
                description:
                  'Executive officers, directors and principal shareholders, and the companies they control. Reviewed at least yearly (215.8).',
                items: {
                  type: 'object',
                  properties: {
                    customer: {
                      type: 'string',
                      'x-control': ControlType.selectMany,
                      dataSource: {
                        source: 'collection',
                        collection: DataType.customer,
                        value: 'sk',
                        label: 'email',
                      },
                    },
                    kind: {
                      type: 'string',
                      enum: [
                        'executive_officer',
                        'director',
                        'principal_shareholder',
                        'related_interest',
                      ],
                    },
                    relatedTo: {
                      type: 'string',
                      description:
                        'A related interest: the insider who controls it.',
                    },
                    note: { type: 'string' },
                  },
                  required: ['customer', 'kind'],
                },
              },
              mlaMaprCapBps: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.mlaMaprCapBps,
                description:
                  'Most MAPR to a covered borrower (Military Lending Act), in basis points.',
              },
              scraRateCapBps: {
                type: 'integer',
                minimum: 0,
                default: BANKING_LENDING_DEFAULTS.scraRateCapBps,
                description:
                  'Most rate on a servicemember’s pre-service debt (SCRA), in basis points.',
              },
              creditorAddress: {
                type: 'string',
                description: 'The bank’s address on adverse-action notices.',
              },
              regulatorName: {
                type: 'string',
                description:
                  'The bank’s federal regulator, named on adverse-action notices (ECOA).',
              },
              regulatorAddress: { type: 'string' },
            },
          },
          collections: {
            type: 'object',
            title: 'Collections',
            collapsible: true,
            properties: {
              callsPer7Days: {
                type: 'integer',
                minimum: 1,
                default: BANKING_COLLECTIONS_DEFAULTS.callsPer7Days,
                description: 'Most call attempts per debt in 7 days (Reg F).',
              },
              windowStart: {
                type: 'string',
                pattern: '^[0-2][0-9]:[0-5][0-9]$',
                default: BANKING_COLLECTIONS_DEFAULTS.windowStart,
                description: 'Earliest contact, in the borrower’s local time.',
              },
              windowEnd: {
                type: 'string',
                pattern: '^[0-2][0-9]:[0-5][0-9]$',
                default: BANKING_COLLECTIONS_DEFAULTS.windowEnd,
                description: 'Latest contact, in the borrower’s local time.',
              },
              conversationCooldownDays: {
                type: 'integer',
                minimum: 0,
                default: BANKING_COLLECTIONS_DEFAULTS.conversationCooldownDays,
                description:
                  'Days after a phone conversation about a debt before the next call (Reg F 1006.14(b)(2)).',
              },
            },
          },
        },
      },
    },
  } as const;
};

/** One reason in an approval reason list: a short label and what it means. */
function approvalReasonSchema() {
  return {
    type: 'object',
    layout: 'horizontal',
    properties: {
      label: { type: 'string', title: 'Reason' },
      description: { type: 'string', title: 'What it means' },
    },
  } as const;
}

const getNotificationCopySchema = () =>
  ({
    type: 'object',
    layout: 'horizontal',
    properties: {
      enable: {
        type: 'boolean',
        group: 'notification',
      },
      to: {
        type: 'string',
        group: 'notification',
      },
      deliveryType: {
        type: 'string',
        enum: ['email', 'sms', 'push'],
        default: 'email',
        group: 'notification',
      },
    },
  } as const);

const getSettingItemSchema = (
  datatype: DataType,
  group = '',
  valueKey = 'sk',
  labelKey?: string | string[],
  filter?: any
) =>
  ({
    type: 'string',
    'x-control': ControlType.selectMany,
    dataSource: {
      source: 'collection',
      collection: datatype,
      valueField: valueKey,
      labelField: labelKey || 'name',
      filter,
    },
    group: group,
  } as const);

const usgh = SettingSchema();

type SettingModel = FromSchema<typeof usgh>;

type BaseSettingType = keyof typeof usgh.properties;
const BaseSettingKeys: { [key in BaseSettingType]?: BaseSettingType } = {};
Object.keys(usgh.properties).forEach(
  (key: string) =>
    (BaseSettingKeys[key as BaseSettingType] = key as BaseSettingType)
);
export { SettingModel, BaseSettingType, BaseSettingKeys };

registerCollection('Setting', DataType.setting, SettingSchema());

import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { DataType, ControlType } from '../../types';
import { FileInfoSchema } from '../file-info';
import { BusinessLocationField } from '../_location-fields';

export const ReservationDefinitionSchema = () => {
  return {
    type: 'object',
    ai: true,
    personalize: true,
    properties: {
      name: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        unique: true,
        transform: 'uri',
        group: 'name',
      },
      type: {
        type: 'string',
        group: 'name',
        enum: ['service', 'interval', 'event', 'service_point', 'pipeline'],
      },
      // For type='pipeline' — the workflow this reservation kicks off when started.
      // The reservation's status mirrors the workflow stage from there.
      workflowName: {
        type: 'string',
        group: 'name',
        rules: [
          { operation: 'notEqual', valueA: '{{type}}', valueB: 'pipeline', action: 'hide' },
        ],
      },
      // For type='service_point' — restrict reservations to a sub-tree of the
      // service-point hierarchy at this location (e.g. "any spot under section
      // patio"). The actual leaf is picked at booking time.
      servicePointParent: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.service_point,
          value: 'name',
          label: 'displayName',
          filter: { 'data.businessLocationId': '{{businessLocationId}}' },
        },
        group: 'name',
        rules: [
          { operation: 'notEqual', valueA: '{{type}}', valueB: 'service_point', action: 'hide' },
        ],
      },
      // For type='service_point' — optional kind filter (e.g. "table", "seat") to
      // narrow the spot picker by service-point kind.
      servicePointKind: {
        type: 'string',
        group: 'name',
        rules: [
          { operation: 'notEqual', valueA: '{{type}}', valueB: 'service_point', action: 'hide' },
        ],
      },
      // active: taking bookings. closed: still shown, takes no new bookings (existing ones
      // can still be changed or cancelled). inactive: switched off, not shown, no bookings.
      status: {
        type: 'string',
        enum: ['active', 'closed', 'inactive'],
        group: 'name',
      },
      // public: listed on the site and by customer-facing assistants. internal: staff only —
      // not listed, customers can't book it.
      visibility: {
        type: 'string',
        enum: ['public', 'internal'],
        default: 'public',
        group: 'name',
      },
      // A staff member's personal calendar: internal, its one host is its owner. Made by the
      // server when they turn on My calendar; its entries make them busy everywhere.
      personal: {
        type: 'boolean',
        hidden: true,
        group: 'name',
      },
      // On a personal calendar only: the person's working hours, when any booking type may book
      // them. Times are HH:MM in officeHours.timezone (the person's zone); `to` <= `from` runs past
      // midnight. Unset = no limit. Once `weekly` has entries, a weekday with no entry (or off) is
      // not worked. A `dates` entry replaces that day's weekly hours (off = the day off). On a day
      // the person is on the published staff rota, their shifts decide instead.
      workingHours: {
        type: 'object',
        hidden: true,
        properties: {
          weekly: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                day: { type: 'string', enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] },
                off: { type: 'boolean' },
                windows: {
                  type: 'array',
                  items: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] },
                },
              },
              required: ['day'],
            },
          },
          dates: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string', format: 'date' },
                off: { type: 'boolean' },
                windows: {
                  type: 'array',
                  items: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] },
                },
                note: { type: 'string' },
              },
              required: ['date'],
            },
          },
        },
      },
      title: {
        type: 'string',
        group: 'title',
      },
      // Null = offered at all venues. Set for single-venue reservation types.
      ...BusinessLocationField(),
      paymentRequired: {
        type: 'boolean',
        group: 'title',
      },
      // Off unless switched on: a fully booked time or day is simply not offered.
      waitlist: {
        type: 'boolean',
        title: 'Offer a waitlist',
        description:
          'When a time is fully booked, let people ask to be told if it opens. Off: fully booked times are not shown.',
        default: false,
      },
      image: FileInfoSchema(),
      description: {
        type: 'string',
        'x-control-variant': 'textarea',
      },
      event: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.event,
          value: 'name',
          label: 'name',
        },
        rules: [
          {
            operation: 'notEqual',
            valueA: 'event',
            valueB: '{{type}}',
            action: 'hide',
          },
        ],
      },
      hosts: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        dataSource: {
          source: 'collection',
          collection: DataType.user,
          value: 'email',
          label: 'email',
        },
      },
      services: {
        collapsible: true,
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              group: 'category',
            },
            categories: {
              type: 'string',
              group: 'category',
            },

            duration: {
              type: 'number',
              group: 'time',
            },
            price: {
              type: 'number',
              group: 'time',
            },
            breakAfter: {
              type: 'number',
              group: 'time',
            },
            images: {
              type: 'array',
              'x-control': ControlType.file,
            },
            description: {
              type: 'string',
              'x-control-variant': 'textarea',
            },
          },
        },
        rules: [
          {
            operation: 'in',
            valueA: ['service_point', 'event'],
            valueB: '{{type}}',
            action: 'hide',
          },
        ],
      },
      workDays: {
        type: 'array',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        items: {
          type: 'string',
        },
        dataSource: {
          source: 'json',
          json: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ],
        },
      },
      officeHours: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            'x-control': ControlType.selectMany,
            'x-control-variant': 'chip',
            dataSource: {
              source: 'function',
              value: 'timezones',
            },
            default: '{{fn:Intl.DateTimeFormat().resolvedOptions().timeZone}}',
            group: 'time',
          },
          startTime: {
            type: 'string',
            'x-control-variant': 'time',
            'x-control': ControlType.date,
            group: 'time',
          },
          endTime: {
            type: 'string',
            'x-control-variant': 'time',
            'x-control': ControlType.date,
            group: 'time',
          },
        },
      },
      blockedTime: {
        type: 'array',
        items: {
          type: 'object',
          'x-control-variant': 'time',
          'x-control': ControlType.dateRange,
          properties: {
            startTime: {
              type: 'string',
              'x-control-variant': 'time',
              'x-control': ControlType.date,
              group: 'btime',
            },
            endTime: {
              type: 'string',
              'x-control-variant': 'time',
              'x-control': ControlType.date,
              group: 'btime',
            },
          },
        },
      },
      // Minimum booking notice: how far ahead a customer must book (2 hours, 1 day). Times inside it are
      // not offered and a customer's booking or move into it is refused; staff can still book sooner.
      minNotice: {
        type: 'number',
        title: 'Minimum booking notice',
        minimum: 0,
        group: 'notice',
      },
      minNoticeUnit: {
        type: 'string',
        title: 'Notice in',
        enum: ['minutes', 'hours', 'days'],
        default: 'hours',
        group: 'notice',
      },
      checkInBy: {
        type: 'number',
        title: 'Check-in by (minutes)',
        group: 'spots',
      },
      spots: {
        type: 'number',
        'x-group': 'group1',
        default: 1,
        group: 'spots',
      },
      meetingLink: {
        type: 'string',
        group: 'venue',
      },
      // The meeting each booking gets: none, the fixed meetingLink, or its own Google Meet / Microsoft
      // Teams / Zoom made in meetingAccount (a connected meeting account, crm/reservations/meeting-accounts;
      // not a staff member's calendar) and, for Google and Microsoft, its calendar meetingCalendar.
      // Not set: the fixed link when there is one. daily / livekit: a video room per booking on the business's own
      // Daily / LiveKit integration, else the platform's (billed per participant minute); no account to pick.
      meetingProvider: {
        type: 'string',
        enum: ['none', 'google_meet', 'teams', 'zoom', 'link', 'daily', 'livekit'],
        group: 'venue',
      },
      meetingAccount: {
        type: 'string',
        group: 'venue',
      },
      meetingCalendar: {
        type: 'string',
        group: 'venue',
      },
      // Who takes a LiveKit video call: a person (the team joins from the booking), or an AI employee (its name):
      // it joins the room when the first guest arrives and talks in its own voice, with its video look.
      meetingTakenBy: {
        type: 'object',
        group: 'venue',
        properties: {
          kind: { type: 'string', enum: ['person', 'ai_employee'], default: 'person' },
          employee: { type: 'string' },
        },
      },
      venue: {
        type: 'string',
        'x-control': ControlType.selectMany,
        'x-control-variant': 'chip',
        'x-group': 'group1',
        dataSource: {
          source: 'collection',
          collection: DataType.location,
          value: 'name',
          label: 'name',
        },
        group: 'venue',
      },
      // Where the visit happens. 'customer': the team goes to the customer — the booking asks
      // for their address, and the visit runs On my way → Arrived → Done (reservation.visit).
      visitAt: {
        type: 'string',
        enum: ['business', 'online', 'customer'],
        default: 'business',
        group: 'venue',
      },
      meetingInfo: {
        type: 'string',
        'x-control-variant': 'textarea',
      },
      form: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.collection,
          value: 'name',
          label: 'name',
        },
        group: 'form',
      },
      bookingType: {
        type: 'string',
        enum: ['unassigned', 'round-robin'],
        group: 'form',
      },
      emails: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
      phones: {
        type: 'array',
        items: {
          type: 'string',
        },
      },
      notifications: {
        type: 'array',
        collapsible: true,
        items: {
          type: 'object',
          ai: true,
          properties: {
            timeBefore: {
              type: 'number',
              group: 'timeBefore',
              description: 'Time before reservation, 0 for immediate',
            },
            unit: {
              type: 'string',
              enum: ['minutes', 'hours', 'days'],
              group: 'timeBefore',
            },
            type: {
              type: 'string',
              enum: ['email', 'sms', 'whatsapp'],
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
              group: 'type',
            },
            template: {
              type: 'string',
              'x-control': ControlType.selectMany,
              'x-control-variant': 'chip',
              dataSource: {
                source: 'collection',
                collection: DataType.messagetemplate,
                value: 'name',
                label: 'name',
              },
            },
            subject: {
              type: 'string',
              description: 'Email subject line (for email notifications)',
            },
            html: {
              type: 'string',
              hideIn: ['form', 'table'],
              'x-control': ControlType.richtext,
              personalize: true,
            },
            text: {
              type: 'string',
              hideIn: ['form', 'table'],
              'x-control-variant': 'textarea',
              personalize: true,
            },
          },
        },
      },
      workflow: {
        type: 'string',
        'x-control': ControlType.selectMany,
        'x-group': 'group2',
        dataSource: {
          source: 'collection',
          collection: DataType.workflow_definition,
          value: 'sk',
          label: 'name',
        },
        group: 'workflow',
      },
    },
    required: ['name'],
  } as const;
};

const cs = ReservationDefinitionSchema();
export type ReservationDefinitionModel = FromSchema<typeof cs>;

registerCollection(
  'Reservation Definition',
  DataType.reservation_definition,
  ReservationDefinitionSchema()
);

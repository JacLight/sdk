import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';

import { ControlType, DataType } from '../../types';
import { BusinessLocationField } from '../_location-fields';
import { FileInfoSchema } from '../file-info';

export const ReservationSchema = () => {
  return {
    type: 'object',
    properties: {
      // Reservation = a forward-looking booking note. The live queue / check-in
      // state is a Task on `reservation-checkin-pipeline` (DataType.task), not a
      // status on this model. Reservation status is just "is this booking still
      // valid" — `pending` until used or marked, `used` once a check-in Task linked
      // back to it, `cancelled`/`no_show` for the bad outcomes.
      status: {
        type: 'string',
        default: 'pending',
        'x-control': 'label',
        readOnly: true,
        enum: [
          'new',
          'pending',
          'confirmed',
          'used',
          'rescheduled',
          'cancelled',
          'no_show',
        ],
        group: 'name',
      },
      usedAt: {
        type: 'string',
        format: 'date-time',
        readOnly: true,
        description:
          'Stamped when a check-in Task linked back to this reservation',
      },
      // Set by the server when the booking is cancelled (by the customer or staff).
      cancelledAt: { type: 'string', format: 'date-time', readOnly: true },
      cancelledBy: { type: 'string', readOnly: true },
      cancelReason: { type: 'string', readOnly: true },
      // A waitlist entry (status 'waitlist'): the day wanted, and the time when the customer picked one.
      waitlist: {
        type: 'object',
        readOnly: true,
        properties: {
          date: { type: 'string', format: 'date' },
          startTime: { type: 'string', format: 'date-time' },
          host: { type: 'string' },
          service: { type: 'string' },
        },
      },
      // Written only by `crm/reservations/reschedule/:id` — one entry per move, oldest first.
      rescheduleHistory: {
        type: 'array',
        readOnly: true,
        hidden: true,
        items: {
          type: 'object',
          properties: {
            fromStartTime: { type: 'string', format: 'date-time' },
            fromEndTime: { type: 'string', format: 'date-time' },
            toStartTime: { type: 'string', format: 'date-time' },
            toEndTime: { type: 'string', format: 'date-time' },
            at: { type: 'string', format: 'date-time' },
            by: { type: 'string' },
            byCustomer: { type: 'boolean' },
            reason: { type: 'string' },
            overrode: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      // What people call it — a meeting's subject. `name` stays the booking reference.
      title: {
        type: 'string',
        group: 'name',
      },
      name: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        unique: true,
        readOnly: true,
        group: 'name',
        title: 'Reservation ID',
        transform: ['random-string::8', 'uri'],
      },
      definition: {
        type: 'string',
        group: 'name',
      },
      reservationDefinitionId: {
        type: 'string',
        group: 'name',
      },
      ...BusinessLocationField(),
      // What this reservation is waiting on / occupies. Mirrors ReservationDefinition.type.
      targetType: {
        type: 'string',
        enum: ['service_point', 'pipeline', 'event', 'interval'],
        group: 'target',
      },
      // For targetType='service_point' — id of the ServicePoint (section/table/seat/...).
      servicePointId: { type: 'string', group: 'target' },
      // For targetType='pipeline' — workflow + current stage.
      workflowName: { type: 'string', group: 'target' },
      currentStageId: { type: 'string', group: 'target' },
      // The lead this booking was made for (the lead's Book action). Staff only; the lead's history records the booking.
      leadId: { type: 'string', hidden: true, group: 'target' },
      // How the reservation got into the system. Drives queue-UI filters and
      // can be branched on by workflow stages (e.g., walk-in jumps the
      // confirmation stage). Default 'online' for self-service flows.
      source: {
        type: 'string',
        enum: [
          'walk-in',
          'phone',
          'online',
          'partner',
          'kiosk',
          'agent',
          'email',
        ],
        default: 'online',
        group: 'target',
      },
      customer: {
        type: 'object',
        layout: 'horizontal',
        properties: {
          name: {
            type: 'string',
            inputRequired: true,
          },
          email: {
            type: 'string',
            inputRequired: true,
          },
          phone: {
            type: 'string',
            inputRequired: true,
          },
        },
      },
      invites: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              inputRequired: true,
            },
            email: {
              type: 'string',
              format: 'email',
              inputRequired: true,
            },
            status: {
              type: 'string',
              enum: ['pending', 'accepted', 'declined'],
              default: 'pending',
            },
          },
          required: ['name', 'email'],
        },
      },
      service: {
        type: 'string',
        group: 'host',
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
        group: 'host',
      },
      partySize: {
        type: 'number',
        group: 'service',
      },
      // Operator-side preference, advisory only. Never holds a service_point;
      // never affects capacity. Surfaces as a badge on the queue row so the
      // host can match preferences when seating at arrival time.
      preferredServicePoint: {
        type: 'string',
        description: 'Optional service_point name slug — host sees as a hint at seating, not a hold.',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.service_point,
          value: 'name',
          label: 'displayName',
          filter: { 'data.businessLocationId': '{{businessLocationId}}' },
        },
        group: 'service',
      },
      preferredServicePointKind: {
        type: 'string',
        description: 'Optional kind (table, booth, patio, bar, room, ...). Host matches at seating.',
        group: 'service',
      },
      startTime: {
        type: 'string',
        format: 'date-time',
        group: 'time',
      },
      endTime: {
        type: 'string',
        format: 'date-time',
        group: 'time',
      },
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
      locationName: {
        type: 'string',
        group: 'time',
      },
      locationType: {
        type: 'string',
        enum: ['physical', 'virtual', 'phone'],
      },
      address: {
        type: 'object',
      },
      // A visit at the customer's address (definition.visitAt = 'customer'), written only by
      // crm/reservations visit steps: On my way (the customer is told the arrival time),
      // Arrived (checks the booking in), Done (what was done, photos, the customer's signature).
      visit: {
        type: 'object',
        readOnly: true,
        hidden: true,
        properties: {
          onTheWayAt: { type: 'string', format: 'date-time' },
          onTheWayBy: { type: 'string' },
          etaMinutes: { type: 'number' },
          etaAt: { type: 'string', format: 'date-time' },
          arrivedAt: { type: 'string', format: 'date-time' },
          arrivedBy: { type: 'string' },
          doneAt: { type: 'string', format: 'date-time' },
          doneBy: { type: 'string' },
          summary: { type: 'string', 'x-control-variant': 'textarea' },
          photos: { type: 'array', items: FileInfoSchema() },
          signature: FileInfoSchema(),
          signedBy: { type: 'string' },
        },
      },
      meetingLink: {
        type: 'string',
        format: 'uri',
        group: 'time',
      },
      meetingInfo: {
        type: 'string',
        'x-control-variant': 'textarea',
      },
      // The meeting the booking type made for this booking (meetingLink is its link). provider:
      // video (ours) | google_meet | teams | link. fallback: our video was used instead of the type's
      // meeting, and why (the host has not connected that calendar...).
      meeting: {
        type: 'object',
        readOnly: true,
        hidden: true,
        properties: {
          provider: { type: 'string' },
          id: { type: 'string' },
          fallback: { type: 'object', properties: { wanted: { type: 'string' }, reason: { type: 'string' }, host: { type: 'string' } } },
          // daily / livekit (video room per booking): the account it was made in, own | platform; the Daily room
          // address; when it opens and closes; closedAt once cancelled; why none was made; minutes billed per call.
          account: { type: 'string' },
          url: { type: 'string' },
          opensAt: { type: 'string', format: 'date-time' },
          closesAt: { type: 'string', format: 'date-time' },
          closedAt: { type: 'string', format: 'date-time' },
          problem: { type: 'string' },
          billed: { type: 'object' },
          // LiveKit call taken by an AI employee (the type's meetingTakenBy): which one, where it is (joining |
          // in_call | ended | taken_over | not_started), why it did not join or stopped (no_credit | no_voice |
          // failed | avatar_failed), who took over, what was said and a short summary after the call.
          ai: {
            type: 'object',
            properties: {
              employee: { type: 'string' },
              title: { type: 'string' },
              state: { type: 'string', enum: ['joining', 'in_call', 'ended', 'taken_over', 'not_started'] },
              problem: { type: 'string' },
              startedAt: { type: 'string', format: 'date-time' },
              endedAt: { type: 'string', format: 'date-time' },
              takenOverBy: { type: 'string' },
              avatar: { type: 'object', properties: { vendor: { type: 'string' }, account: { type: 'string' }, conversationId: { type: 'string' } } },
              transcript: { type: 'array', items: { type: 'object', properties: { role: { type: 'string' }, text: { type: 'string' }, at: { type: 'string' } } } },
              summary: { type: 'string' },
            },
          },
        },
      },
      // The events this booking put in staff members' connected Google / Outlook calendars.
      externalEvents: {
        type: 'array',
        readOnly: true,
        hidden: true,
        items: {
          type: 'object',
          properties: {
            provider: { type: 'string' },
            calendarId: { type: 'string' },
            eventId: { type: 'string' },
            owner: { type: 'string' },
          },
        },
      },
      hosts: {
        group: 'hosts',
        groupLayout: 'flat',
        type: 'string',
      },
    },
    required: ['name'],
  } as const;
};

const cs = ReservationSchema();
export type ReservationModel = FromSchema<typeof cs>;

registerCollection('Reservation', DataType.reservation, ReservationSchema());

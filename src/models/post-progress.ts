import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../default-schema';
import { DataType } from '../types';

/**
 * One person's way through a multi-page post — a course they are taking, an
 * application or multi-stage form they are filling in. One record per person
 * per post; the person is the record's BaseModel `owner`.
 * `progress` holds what the person has done, keyed by page id.
 */
export const PostProgressSchema = () =>
  ({
    type: 'object',
    properties: {
      postId: { type: 'string', description: 'sk of the post' },
      status: { type: 'string', enum: ['active', 'completed', 'withdrawn'], default: 'active' },
      enrolledAt: { type: 'string', format: 'date-time' },
      dueAt: { type: 'string', format: 'date-time' },
      completedAt: { type: 'string', format: 'date-time' },
      accessUntil: { type: 'string', format: 'date-time', description: 'Bought for a time (product contentAccessDays): open until then. Empty: for good.' },
      percent: { type: 'number', description: 'Kept by the server on every save: % of the post done, so learners sort and filter in the database.' },
      waitingReview: { type: 'array', items: { type: 'string' }, description: 'Kept by the server on every save: the items sent in and waiting for a reviewer.' },
      next: { type: 'string', description: 'Kept by the server on every save: the first open item not done yet — where the person is.' },
      seconds: { type: 'number', description: 'Kept by the server: active time on the post, in seconds — the sum of its items.' },
      lastActiveAt: { type: 'string', format: 'date-time', description: 'When the person last used the post (read, sent, watched).' },
      source: {
        type: 'object',
        description: 'Where it came from when it was bought: the order and the product; for a place a buyer sent, who sent it and when.',
        properties: {
          orderId: { type: 'string' },
          product: { type: 'string' },
          sentBy: { type: 'string', description: 'A place sent by its buyer: the buyer\'s email.' },
          from: { type: 'string', description: 'The buyer\'s name, as the email named them.' },
          sentAt: { type: 'string', format: 'date-time' },
        },
      },
      givenTo: { type: 'string', description: 'The buyer\'s own place, sent on to someone else (their email); this record is then withdrawn.' },
      givenAt: { type: 'string', format: 'date-time' },
      takenBack: {
        type: 'object',
        description: 'A place its buyer took back before it was started: withdrawn, and the place is the buyer\'s to send again.',
        properties: { by: { type: 'string' }, at: { type: 'string', format: 'date-time' } },
      },
      decision: {
        type: 'object',
        description: 'A course whose buyer decides (course.buyerDecides): the buyer\'s pass or fail for this person, once every page before the certificate is done. Passed opens the certificate.',
        properties: { status: { type: 'string', enum: ['passed', 'failed'] }, by: { type: 'string' }, at: { type: 'string', format: 'date-time' }, note: { type: 'string' } },
      },
      progress: {
        type: 'object',
        description: 'Keyed by toc node id.',
        additionalProperties: {
          type: 'object',
          properties: {
            done: { type: 'boolean' },
            at: { type: 'string', format: 'date-time' },
            score: { type: 'number' },
            percent: { type: 'number', description: 'Watched % for video content.' },
            seconds: { type: 'number', description: 'Active time on the item, in seconds, as the server counted it (each report bounded by the time since the last).' },
            firstAt: { type: 'string', format: 'date-time', description: 'When the person first opened the item.' },
            lastAt: { type: 'string', format: 'date-time', description: 'When the person was last on the item.' },
            visits: { type: 'number', description: 'How many times the person opened the item.' },
            unlocked: {
              type: 'object',
              description: 'Opened for this person by staff: the item opens whatever its conditions say.',
              properties: { by: { type: 'string' }, at: { type: 'string', format: 'date-time' }, note: { type: 'string' } },
            },
            waived: {
              type: 'object',
              description: 'Passed by staff without the person doing it: counts as done, approved and scored for what it opens.',
              properties: { by: { type: 'string' }, at: { type: 'string', format: 'date-time' }, note: { type: 'string' } },
            },
            hold: {
              type: 'object',
              description: 'A certificate page held for the buyer\'s decision (course.buyerDecides, a place the buyer sent): shut until they pass the person.',
              properties: { by: { type: 'string', description: 'The buyer\'s email.' } },
            },
            answerRef: { type: 'string', description: 'datatype/sk of the record the page saved (form answer, upload).' },
            tries: { type: 'number', description: 'A scored page: how many times its answers were marked.' },
            triesBefore: { type: 'number', description: "Tries before a reviewer last asked for changes — they don't count against the page's `quiz.attempts`." },
            marks: { type: 'object', additionalProperties: { type: 'boolean' }, description: 'A scored page: which questions of the last try were right, by name.' },
            certificate: {
              type: 'object',
              description: 'A certificate page: the signed_document issued for this person.',
              properties: {
                envelopeId: { type: 'string' },
                number: { type: 'string' },
                status: { type: 'string', enum: ['issued', 'waiting'], description: 'waiting: sent to a signer who signs each one.' },
                issuedAt: { type: 'string', format: 'date-time' },
              },
            },
            reviews: {
              type: 'array',
              description: 'Every reviewer decision on the item, oldest first; `review` is the one that stands.',
              items: {
                type: 'object',
                properties: { status: { type: 'string', enum: ['approved', 'changes'] }, by: { type: 'string' }, at: { type: 'string', format: 'date-time' }, note: { type: 'string' } },
              },
            },
            review: {
              type: 'object',
              description: 'Set when the item needs approval: the decision is recorded here, no workflow.',
              properties: {
                status: { type: 'string', enum: ['pending', 'approved', 'changes'] },
                by: { type: 'string' },
                at: { type: 'string', format: 'date-time' },
                note: { type: 'string' },
              },
            },
          },
        },
      },
    },
    required: ['postId'],
  }) as const;

const pp = PostProgressSchema();
export type PostProgressModel = FromSchema<typeof pp>;

registerCollection('Post Progress', DataType.post_progress, PostProgressSchema());

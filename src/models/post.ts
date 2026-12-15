import { FromSchema } from 'json-schema-to-ts';

import { DataType, ControlType } from '../types';
import { registerCollection } from '../default-schema';
import { FileInfoSchema } from './file-info';

export const PostSchema = () => {
  return {
    type: 'object',
    properties: {
      contentType: {
        type: 'string',
        enum: ['post', 'documentation', 'ebook', 'course', 'blog-series'],
        default: 'post',
        'x-control': ControlType.selectMany,
        group: 'template',
        groupLayout: 'flat',
        description: 'The type of content this represents',
        hidden: true,
      },
      template: {
        type: 'string',
        'x-control': ControlType.selectMany,
        groupLayout: 'flat',
        group: 'template',
        dataSource: {
          source: 'collection',
          collection: DataType.flexdata,
          value: 'name',
          label: 'name',
          filter: { 'data.application': 'ViewComponent' },
        },
      },
      // The websites this post appears on — one post can be on several sites'
      // blogs. Blog analytics count a site's posts by it; a post with no sites
      // listed belongs to every site.
      sites: {
        type: 'array',
        items: {
          type: 'string',
        },
        'x-control-variant': 'chip',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.site,
          value: 'name',
          label: 'name',
        },
      },
      title: {
        type: 'string',
      },
      slug: {
        type: 'string',
        title: 'Slug',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        minLength: 3,
        maxLength: 100,
        unique: true,
        default: '{{title}}',
        groupLayout: 'flat',
        transform: ['uri', 'lowercase'],
      },
      summary: {
        type: 'string',
        'x-control-variant': 'textarea',
      },
      coverImage: {
        type: 'string',
        'x-control': ControlType.file,
        collapsible: true,
      },
      content: {
        type: 'string',
        'x-control': ControlType.richtext,
        hideIn: ['table'],
        description:
          'Single-page body. For multi-page documents use `pages` instead.',
      },
      /**
       * Multi-page documents (ebooks, courses, magazines, documentation, video courses)
       * hold every page inside this single post record. The `toc` below references pages by id.
       *
       * Mode is decided by the POST's root-level `subschema` (BaseModel.subschema):
       *   - No subschema  → BlockNote pages. CS owns the page shape: id + title + content.
       *   - Has subschema → Form pages. The user's schema defines the entire page shape;
       *                     CS just hands the page to AppmintForm and gets out of the way.
       *                     The user may not even have a `content` field — that's their call.
       *
       * Pages are intentionally open-ended (`additionalProperties: true`) so user-schema fields
       * coexist with the few standard fields CS knows about. The only required field is `id`
       * because TOC nodes reference it.
       */
      pages: {
        type: 'array',
        hidden: true,
        items: {
          type: 'object',
          additionalProperties: true,
          properties: {
            title: {
              type: 'string',
              description: 'Optional. Used for TOC display when present.',
            },
            id: {
              type: 'string',
              description: 'Stable page id — required, referenced by `toc`',
              title: 'Slug',
              pattern: '^[a-zA-Z_\\-0-9]*$',
              minLength: 3,
              maxLength: 100,
              unique: true,
              default: '{{title}}',
              groupLayout: 'flat',
              transform: ['uri', 'lowercase'],
            },
            summary: {
              type: 'string',
              description: 'Optional. Short summary / excerpt of the page used in listings / previews.',
            },
            content: {
              type: 'string',
              description:
                'The page body: HTML (powered by appmint.js for forms, uploads and anything interactive). ' +
                'A collection\'s form goes in as a placeholder the site renders: `<wm-form data-collection="<collection name>" data-program-answer></wm-form>`. ' +
                'What the page reports back is marked on elements: every question input on a page (radio, checkbox, text) goes INSIDE one ' +
                '`<form data-program-answer> … <button type="submit">Submit</button></form>` — inputs outside a form are never sent; ' +
                'on submit its values are the answer, marked against `answerKey`; ' +
                '`<video|audio|iframe data-program-progress="watched">` reports how much was played; ' +
                '`<button data-program-progress="done">` marks the page done. Multiple-choice options use plain values ' +
                '(a, b, c…) — never put which one is correct in the HTML.',
            },
            type: {
              type: 'string',
              enum: ['text', 'video', 'audio', 'pdf', 'quiz', 'form', 'assignment', 'download', 'appointment', 'certificate'],
              description: 'Course posts: what the item is — the player shows its icon. `appointment` books a session (done when attended); `certificate` issues the learner\'s certificate when it opens.',
            },
            appointment: {
              type: 'object',
              description: 'An `appointment` page: the learner books a session of this booking type there; the page is done when the booking is marked attended.',
              properties: {
                definition: { type: 'string', description: 'sk of the reservation_definition (booking type) to book.' },
                service: { type: 'string', description: 'One of that booking type\'s services, by name. Empty: the learner picks.' },
              },
            },
            certificate: {
              type: 'object',
              description:
                'A `certificate` page: issued as a signed_document when the page opens for a learner (its conditions hold). ' +
                'Same template shape as an e-sign form (`documents` + `spots`). Spot role `learner` is filled by the server — ' +
                'type name = their name, date = completion date, text with field `course` | `number` | `issuer` (the business). ' +
                'Any other role is a signer from `signers`. No documents: the system\'s default certificate.',
              properties: {
                documents: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      file: { type: 'object', properties: { path: { type: 'string' }, url: { type: 'string' }, name: { type: 'string' }, mimeType: { type: 'string' } } },
                      pages: { type: 'array', items: { type: 'object', properties: { width: { type: 'number' }, height: { type: 'number' } } } },
                    },
                  },
                },
                spots: {
                  type: 'array',
                  items: {
                    type: 'object',
                    additionalProperties: true,
                    properties: {
                      id: { type: 'string' },
                      fileIndex: { type: 'number' },
                      page: { type: 'number' },
                      x: { type: 'number' },
                      y: { type: 'number' },
                      width: { type: 'number' },
                      height: { type: 'number' },
                      type: { type: 'string', enum: ['signature', 'initials', 'date', 'name', 'text'] },
                      role: { type: 'string' },
                      field: { type: 'string' },
                      label: { type: 'string' },
                    },
                  },
                },
                signers: {
                  type: 'array',
                  description: 'Who signs it, one per role. `saved`: their signature, captured here once, goes on every certificate. `each`: every certificate is sent to them to sign (e-sign); the learner gets it once they have.',
                  items: {
                    type: 'object',
                    properties: {
                      role: { type: 'string' },
                      name: { type: 'string' },
                      title: { type: 'string', description: 'Shown under the signature, e.g. "Program Director".' },
                      email: { type: 'string', format: 'email' },
                      mode: { type: 'string', enum: ['saved', 'each'], default: 'saved' },
                      signature: { type: 'object', properties: { path: { type: 'string' }, url: { type: 'string' }, mimeType: { type: 'string' } } },
                    },
                  },
                },
              },
            },
            duration: { type: 'string', description: 'Course posts: how long it takes, as shown (e.g. "5 min").' },
            free: { type: 'boolean', description: 'Open to anyone, even when the post is for buyers only (a free lesson of a paid course).' },
            reviewers: { type: 'array', items: { type: 'string' }, description: 'Course posts: who marks this content when it needs a human (emails or groups).' },
            answerKey: {
              type: 'object',
              description:
                'Correct answers for the questions in `content`, by input name: { [name]: { correct: [values] } } — e.g. ' +
                'a radio group name="capital" with the right option value="b" → { capital: { correct: ["b"] } }; for select-all, every right value. ' +
                'Never sent to readers; the server marks submitted answers against it and records the score (0–100).',
              additionalProperties: {
                type: 'object',
                properties: { correct: { type: 'array', items: { type: 'string' } } },
              },
            },
            quiz: {
              type: 'object',
              description: 'A page with an `answerKey`: how it is taken. All optional.',
              properties: {
                attempts: { type: 'number', minimum: 0, description: 'How many times its answers can be sent. Empty or 0: as often as the learner likes.' },
                shuffle: { type: 'boolean', description: 'The questions in a different order for each learner and each try.' },
                shuffleChoices: { type: 'boolean', description: "Each question's choices in a different order too." },
                draw: { type: 'number', minimum: 0, description: "Ask this many of the page's questions, a fresh pick each try. Empty: all of them." },
                showResults: {
                  type: 'string',
                  enum: ['questions', 'answers', 'score', 'none'],
                  default: 'questions',
                  description: 'What the learner sees after sending: each question right or not; that and the right answer to the ones they got wrong; only the score; or nothing (only passed or not, when it opens a later step).',
                },
              },
            },
            conditions: {
              type: 'array',
              description: 'Course posts: this opens only when every condition holds. Put them exactly where progress should wait.',
              items: {
                type: 'object',
                properties: {
                  item: { type: 'string', description: 'An earlier toc item id (a page or a whole chapter).' },
                  check: {
                    type: 'string',
                    enum: ['done', 'approved', 'score', 'watched', 'percent', 'days', 'date'],
                    description: 'done = completed; approved = a reviewer approved it; score = its score ≥ min; watched = video watched ≥ min %; percent = chapter ≥ min % complete; days = drip, opens `min` days after the learner enrolled (no `item`); date = opens on `at` (no `item`).',
                  },
                  min: { type: 'number', minimum: 0, maximum: 365 },
                  at: { type: 'string', format: 'date-time', description: 'check `date`: when it opens.' },
                },
              },
            },
          },
        },
      },
      /**
       * Table of contents — author-managed page-level structure that points to entries in
       * `pages` by id. Replaces the previous separate `DataType.navigation` document.
       *
       * Each TocNode may also carry an `anchor` (a heading id within the linked page) so
       * sub-headings inside a page can act as navigation targets without being separate pages.
       */
      toc: {
        type: 'array',
        hidden: true,
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            pageId: {
              type: 'string',
              description: 'Which page this node points to',
            },
            anchor: {
              type: 'string',
              description: 'Optional heading id inside the page',
            },
            children: {
              type: 'array',
              items: { type: 'object', additionalProperties: true },
            },
            free: { type: 'boolean', description: 'Open to anyone, even when the post is for buyers only — a chapter marks everything under it.' },
            conditions: {
              type: 'array',
              description: 'Course posts: this opens only when every condition holds. Put them exactly where progress should wait.',
              items: {
                type: 'object',
                properties: {
                  item: { type: 'string', description: 'An earlier toc item id (a page or a whole chapter).' },
                  check: {
                    type: 'string',
                    enum: ['done', 'approved', 'score', 'watched', 'percent', 'days', 'date'],
                    description: 'done = completed; approved = a reviewer approved it; score = its score ≥ min; watched = video watched ≥ min %; percent = chapter ≥ min % complete; days = drip, opens `min` days after the learner enrolled (no `item`); date = opens on `at` (no `item`).',
                  },
                  min: { type: 'number', minimum: 0, maximum: 365 },
                  at: { type: 'string', format: 'date-time', description: 'check `date`: when it opens.' },
                },
              },
            },
          },
        },
      },
      // Access — same rules as crm_form; the server enforces them on reading the post (and enrolling, for a course).
      authenticationType: {
        type: 'string',
        enum: ['none', 'magic-link', 'code', 'password', 'email', 'purchase'],
        default: 'none',
        description:
          'Who must do what before it opens — the one access setting. `none` asks nothing; ' +
          '`magic-link` emails a link (or one-time code) to prove the address; `code` asks for the access code — the shared ' +
          '`accessCode`, or a participant\'s own code, which their invitation link carries; `password` signs in; ' +
          '`email` only asks for an address and does not verify it; `purchase` opens to buyers — the people a product ' +
          'that sells this post (product `content`) was bought by — and to anything marked `free`.',
        group: 'access',
      },
      accessCode: {
        type: 'string',
        description: 'The shared code people type when `authenticationType` is `code`.',
        group: 'access',
        rules: [{ operation: 'notEqual', valueA: '{{authenticationType}}', valueB: 'code', action: 'hide' }],
      },
      startDate: {
        type: 'string',
        format: 'date-time',
        description: 'Not available before this.',
        group: 'date',
      },
      endDate: {
        type: 'string',
        format: 'date-time',
        description: 'Not available after this.',
        group: 'date',
      },
      invitationTemplate: {
        type: 'string',
        description: 'Message template used to invite participants.',
        'x-control': ControlType.selectMany,
        maxItems: 1,
        group: 'date',
        dataSource: {
          source: 'collection',
          collection: DataType.messagetemplate,
          label: 'name',
          value: 'name',
        },
      },
      participants: {
        type: 'array',
        collapsible: true,
        description: 'The people it is sent to. Each opens it with their own access code.',
        items: {
          type: 'object',
          layout: 'horizontal',
          properties: {
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
            accessCode: { type: 'string', styleClass: 'w-20' },
            role: { type: 'string', styleClass: 'w-20' },
            invitedAt: { type: 'string', format: 'date-time', readOnly: true },
            inviteCount: { type: 'number', readOnly: true },
          },
        },
      },
      course: {
        type: 'object',
        description: 'Set to make this post a course people enroll in. Progress lives in post_progress.',
        collapsible: true,
        properties: {
          dueInDays: { type: 'number', minimum: 0 },
          layout: {
            type: 'string',
            enum: ['sidebar', 'steps'],
            default: 'sidebar',
            description: 'How the player shows it: `sidebar` lists the outline beside the content (courses, training); `steps` shows one step at a time (applications, multi-stage forms).',
          },
          buyerDecides: {
            type: 'boolean',
            default: false,
            description: 'Places bought on it: the buyer passes or fails each person they sent one to, once they finish; passed issues the certificate. Off: certificates follow the course alone.',
          },
          navigation: {
            type: 'string',
            enum: ['sidebar', 'top', 'none'],
            description: 'Where the steps sit: `sidebar` beside the page (sections collapsible), `top` a numbered stepper, `none` progress only. Defaults to `top` for steps, `sidebar` otherwise.',
          },
        },
      },
      media: {
        type: 'array',
        'x-control': ControlType.file,
        items: FileInfoSchema(),
        collapsible: true,
      },
      author: {
        type: 'object',
        collapsible: true,
        properties: {
          name: {
            type: 'string',
            minLength: 3,
            maxLength: 150,
          },
          bio: {
            type: 'string',
            'x-control': ControlType.richtext,
          },
          email: {
            type: 'string',
            format: 'email',
            minLength: 3,
            maxLength: 150,
          },
          website: {
            type: 'string',
          },
        },
      },
    },
  } as const;
};

const rt = PostSchema();
export type PostModel = FromSchema<typeof rt>;

registerCollection('Post', DataType.post, PostSchema());

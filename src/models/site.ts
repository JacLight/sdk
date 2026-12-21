import { FromSchema } from 'json-schema-to-ts';
import { DataType, ControlType } from '../types';
import { getLanguages, getSiteFeatureList } from '../data';
import { BusinessLocationsField } from './_location-fields';

import { registerCollection } from '../default-schema';
import { FileInfoSchema } from './file-info';

const getAccountFeatures = () => [
  { label: 'Overview', value: 'overview' },
  { label: 'Projects', value: 'projects' },
  { label: 'Files', value: 'files' },
  { label: 'Orders', value: 'orders' },
  { label: 'Downloads', value: 'downloads' },
  { label: 'Courses', value: 'courses' },
  { label: 'Returns', value: 'returns' },
  { label: 'Subscriptions', value: 'subscriptions' },
  { label: 'Gift Cards', value: 'gift-cards' },
  { label: 'Store Credit', value: 'store-credit' },
  { label: 'Shared Accounts', value: 'shared-accounts' },
  { label: 'Events', value: 'events' },
  { label: 'Wishlists', value: 'wishlists' },
  { label: 'Reservations', value: 'reservations' },
  { label: 'Payments', value: 'payments' },
  { label: 'Benefits', value: 'benefits' },
  { label: 'Affiliates', value: 'affiliates' },
  { label: 'Marketplace', value: 'seller' },
  { label: 'Messages', value: 'messages' },
  { label: 'Tickets', value: 'tickets' },
  { label: 'Forms', value: 'forms' },
  { label: 'Notifications', value: 'notifications' },
  { label: 'Profile', value: 'profile' },
  { label: 'Addresses', value: 'addresses' },
  { label: 'Help', value: 'help' },
];

export const SiteSchema = () => {
  return {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        pattern: '^[a-zA-Z_\\-0-9]*$',
        minLength: 3,
        maxLength: 50,
        unique: true,
        transform: 'uri',
        readOnly: true,
        layoutGroup: 'info',
        group: 'name',
      },
      homePage: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.page,
          value: 'name',
          label: 'name',
          filter: { 'data.site': '{{name}}' },
        },
        group: 'name',
        layoutGroup: 'info',
      },
      title: {
        type: 'string',
        layoutGroup: 'info',
        group: 'title',
      },
      isDefault: {
        type: 'boolean',
        // At most one site per org holds this. The repository clears it
        // everywhere else on write — unlike `unique`, which rejects the change
        // and would leave the old default in place for ever.
        exclusive: true,
        group: 'title',
        default: false,
        layoutGroup: 'info',
      },
      domain: {
        type: 'string',
        format: 'hostname',
        placeholder: 'example.com',
        layoutGroup: 'info',
        group: 'domain',
      },
      hostName: {
        type: 'string',
        format: 'hostname',
        placeholder: 'example.com',
        layoutGroup: 'info',
        readOnly: true,
        group: 'domain',
      },
      aliases: {
        type: 'array',
        items: {
          type: 'string',
          format: 'hostname',
          placeholder: 'example.com',
        },
        layoutGroup: 'info',
      },
      description: {
        type: 'string',
        'x-control-variant': 'textarea',
        layoutGroup: 'info',
        hideSocialControl: true,
      },
      keywords: {
        'x-control-variant': 'textarea',
        type: 'string',
        layoutGroup: 'info',
        hideSocialControl: true,
      },
      favicon: {
        type: 'string',
        format: 'uri',
        layoutGroup: 'info',
      },
      robots: {
        type: 'string',
        layoutGroup: 'info',
      },
      seo: {
        type: 'object',
        layoutGroup: 'info',
        properties: {
          noIndex: { type: 'boolean', default: false, description: 'Keep the whole site out of search results (robots.txt and every page say noindex).' },
        },
      },
      sitemap: {
        type: 'array',
        title: 'Sitemap',
        layoutGroup: 'info',
        description: 'Which pages are in the sitemap (and open to search). Empty: every page. A rule on a page covers the pages under it; with any "in" rule, pages no rule reaches are out.',
        items: {
          type: 'object',
          properties: {
            page: { type: 'string', title: 'Page', description: 'The page, by name.' },
            rule: { type: 'string', title: 'Rule', enum: ['in', 'out', 'in-not-children'], default: 'out' },
          },
        },
      },
      logo: {
        ...FileInfoSchema(),
        layoutGroup: 'logo',
      },
      image: {
        ...FileInfoSchema(),
        layoutGroup: 'logo',
      },
      loginRedirect: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.page,
          value: 'name',
          label: 'name',
          filter: { 'data.site': '{{name}}' },
        },
        layoutGroup: 'settings',
        group: 'login',
      },
      logoutRedirect: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.page,
          value: 'name',
          label: 'name',
          filter: { 'data.site': '{{name}}' },
        },
        layoutGroup: 'settings',
        group: 'login',
      },
      // Contact (customer) fields the sign-up page asks for, besides name and email.
      signupFields: {
        type: 'array',
        title: 'Sign-up fields',
        layoutGroup: 'settings',
        group: 'login',
        items: {
          type: 'object',
          properties: {
            field: { type: 'string' },
            label: { type: 'string' },
            required: { type: 'boolean' },
          },
        },
      },
      // New accounts made on this site wait on this workflow (by name) until approved, and cannot sign in
      // until then. Empty: accounts open right away. Staff-added and imported customers never wait.
      signupApproval: {
        type: 'string',
        title: 'Sign-up approval',
        description: 'The workflow new accounts wait on until approved. Empty: accounts open right away.',
        dataSource: {
          source: 'collection',
          collection: DataType.workflow_definition,
          value: 'name',
          label: 'title',
        },
        layoutGroup: 'settings',
        group: 'login',
      },
      // The platform's "Your account is approved" email after a held sign-up is approved. Off: the
      // business sends its own welcome (an automation) and the customer gets only that one.
      signupApprovedEmail: {
        type: 'boolean',
        title: 'Email customers when approved',
        description: 'Send the "Your account is approved" email, with a button that signs them straight in. Off when you send your own welcome email.',
        default: true,
        layoutGroup: 'settings',
        group: 'login',
      },
      // Confirming a customer's email and phone with a code. Ask: My Account asks until it is done.
      // Required: no session until the code is in (sign-in answers with a challenge). Opening an
      // emailed sign-in link or a texted code counts as confirming that address.
      signupVerification: {
        type: 'object',
        title: 'Customer verification',
        layoutGroup: 'settings',
        group: 'login',
        properties: {
          email: { type: 'string', title: 'Email', enum: ['off', 'ask', 'required'], default: 'off' },
          phone: { type: 'string', title: 'Phone', enum: ['off', 'ask', 'required'], default: 'off' },
        },
      },
      // How customers sign in on this site. Left unset: password and email link, as before.
      // Google and GitHub use the business's own sign-in app (the GoogleSignIn / GitHubSignIn
      // integration); switched on here, their button shows on this site's sign-in page.
      signIn: {
        type: 'object',
        title: 'Sign-in',
        layoutGroup: 'settings',
        group: 'login',
        properties: {
          password: { type: 'boolean', title: 'Password', default: true },
          magicLink: { type: 'boolean', title: 'Email link', default: true },
          code: { type: 'boolean', title: 'Sign-in code', default: false },
          google: { type: 'boolean', title: 'Google', default: false },
          github: { type: 'boolean', title: 'GitHub', default: false },
        },
      },
      // Which page answers an address the site has no page for: old links (a business moving
      // here from another platform), each error, and every address while the site is offline.
      routing: {
        type: 'object',
        title: 'URL routing',
        layoutGroup: 'settings',
        properties: {
          paths: {
            type: 'array',
            title: 'Old links',
            description: 'An exact path (/collections/sale) or everything under one (/women/shorts/*), and the page that answers it.',
            items: {
              type: 'object',
              properties: {
                match: { type: 'string', title: 'Path' },
                page: { type: 'string', title: 'Page', description: 'The page, by name.' },
                mode: { type: 'string', title: 'Answer', enum: ['show', 'redirect'], default: 'show', description: 'show: the page at the old address. redirect: a permanent move (301) to the page\'s own address.' },
              },
              required: ['match', 'page'],
            },
          },
          errors: {
            type: 'array',
            title: 'Error pages',
            items: {
              type: 'object',
              properties: {
                code: { type: 'string', title: 'Error', enum: ['404', '500'], description: '404: no page at that address. 500: the page could not be shown.' },
                page: { type: 'string', title: 'Page', description: 'The page, by name.' },
              },
              required: ['code', 'page'],
            },
          },
          offline: {
            type: 'object',
            title: 'Site offline',
            properties: {
              on: { type: 'boolean', title: 'Offline', default: false },
              page: { type: 'string', title: 'Page', description: 'The one page every address shows while the site is offline.' },
              until: { type: 'string', format: 'date-time', title: 'Back online at', description: 'Optional. The site comes back by itself at this time.' },
            },
          },
        },
      },
      currencies: {
        type: 'array',
        description: "The currencies this site sells in, from the business's own: its base currency and the ones on Currencies. Empty = the base currency only.",
        'x-control-variant': 'chip',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.currency,
          value: 'name',
          label: 'name',
        },
        layoutGroup: 'settings',
        group: 'currencies',
      },
      defaultCurrency: {
        type: 'string',
        description: "The currency the site opens in. Empty = the business's base currency; a site may pick another of its currencies.",
        'x-control': ControlType.selectSingle,
        dataSource: {
          source: 'collection',
          collection: DataType.currency,
          value: 'name',
          label: 'name',
        },
        layoutGroup: 'settings',
        group: 'currencies',
      },
      languages: {
        type: 'array',
        'x-control-variant': 'chip',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'json',
          json: getLanguages(),
        },
        layoutGroup: 'settings',
        group: 'languages',
      },
      defaultLanguage: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'self',
          value: 'languages',
          label: 'languages',
        },
        layoutGroup: 'settings',
        group: 'languages',
      },
      languageSwitch: {
        type: 'string',
        enum: ['icons', 'full', 'none'],
        layoutGroup: 'settings',
        group: 'search',
      },
      searchBar: {
        type: 'string',
        enum: ['top', 'bottom', 'none'],
        layoutGroup: 'settings',
        group: 'search',
      },
      showLogin: {
        type: 'boolean',
        'x-control-variant': 'switch',
        layoutGroup: 'settings',
        group: 'switch',
      },
      publishedPagesOnly: {
        type: 'boolean',
        'x-control-variant': 'switch',
        group: 'switch',
      },
      darkMode: {
        type: 'string',
        enum: ['auto', 'switch', 'on', 'off'],
        default: 'auto',
        group: 'theme',
        layoutGroup: 'settings',
      },
      chatConfig: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.chat_config,
          value: 'sk',
          label: 'name',
        },
        group: 'chat',
        layoutGroup: 'settings',
      },
      chatAppId: {
        type: 'string',
        'x-control': ControlType.selectMany,
        dataSource: {
          source: 'collection',
          collection: DataType.user,
          value: 'username',
          label: ['username'],
          filter: { 'data.groups': 'System' },
        },
        group: 'chat',
      },
      /**
       * What this site does, one row per feature: whether it is on, and for the
       * features that take over a page, which page.
       *
       * One list rather than a chip list of names plus a separate list of pages:
       * features keep being added, and two places to edit meant a site could
       * name a page for a feature it had not switched on.
       *
       * The named page still renders through the normal [[...slug]] pipeline and
       * only its BODY is swapped, so the site template keeps wrapping it.
       * Matching is on the page name, so a child path (`/pay/INV-1042`) reaches
       * the same feature. Features that are not pages — live chat, audio player
       * — simply leave `page` empty.
       */
      features: {
        type: 'array',
        collapsible: true,
        layoutGroup: 'settings',
        items: {
          type: 'object',
          hideLabel: true,
          properties: {
            feature: {
              type: 'string',
              'x-control': ControlType.selectMany,
              options: getSiteFeatureList(),
              group: 'feature',
            },
            // enable: on, with the feature's built-in component on its pages.
            // disable: off — the row is kept, the feature stops running.
            // custom: on, but the built-in component is turned off at its pages
            // (every page in `pages`): only the page's own content loads there (a
            // custom store built from page blocks); addresses, links and data
            // still work. Rows saved before this hold true (enable) / false (disable).
            enabled: {
              type: ['string', 'boolean'],
              enum: ['enable', 'disable', 'custom', true, false],
              'x-control': ControlType.selectMany,
              options: [
                { label: 'Enable', value: 'enable' },
                { label: 'Disable', value: 'disable' },
                { label: 'Custom', value: 'custom' },
              ],
              default: 'enable',
              description: "Enable: on with the built-in component. Disable: off, the row is kept. Custom: on, only the page's own content loads.",
              group: 'feature',
            },
            // The feature's pages by key (the Site Features catalogue's `pages`): `main` its own page,
            // any other named for what it shows (the store's `product` and `category`, the
            // marketplace's `seller` and `sellers`). Each is the page's address. A key not set: the
            // catalogue's default (see featurePageAddress).
            pages: {
              type: 'object',
              description:
                "The feature's pages by key: main (its own page), and the others it has (the store's product and category pages). Each is the page's address. Not set: the feature's default.",
              additionalProperties: { type: 'string' },
              group: 'feature',
            },
          },
        },
      },
      storefront: {
        type: 'object',
        hideLabel: true,
        properties: {
          template: {
            type: 'string',
            enum: ['default', 'modern', 'boutique', 'none'],
            group: 'template',
          },
          quickView: {
            type: 'string',
            enum: ['none', 'dialog', 'drawer-left', 'drawer-right'],
            group: 'template',
            default: 'left',
          },
          // Who sees prices in this store; a product's own `priceShown` wins.
          // in_cart: "Add to cart to see the price"; signed_in: guests see
          // "Sign in to see the price" and cannot add to cart.
          priceShown: {
            type: 'string',
            title: 'Price shown',
            enum: ['always', 'in_cart', 'signed_in'],
            default: 'always',
            group: 'template',
          },
          // Off: a shopper who is not signed in cannot check out — the server refuses the
          // order (403 GUEST_CHECKOUT_OFF) and the checkout asks them to sign in. Staff and
          // POS sales are not affected. Unset = on.
          guestCheckout: {
            type: 'boolean',
            title: 'Guest checkout',
            default: true,
            description: 'Off: shoppers sign in, or create an account, before they check out.',
            group: 'template',
          },
          // On: a signed-in shopper sees "Request a quote" on the cart; the server makes a quote
          // (invoice status `quote`) from the cart at their prices. `groups`: only customers in one
          // of these customer groups may ask (empty: any signed-in customer). Unset = off.
          quoteRequests: {
            type: 'object',
            title: 'Quote requests',
            group: 'template',
            properties: {
              enabled: {
                type: 'boolean',
                title: 'Let customers request a quote',
                default: false,
                description: 'Signed-in shoppers see "Request a quote" on the cart.',
              },
              groups: {
                type: 'array',
                title: 'Only these customer groups',
                description: 'Empty: any signed-in customer may ask.',
                items: { type: 'string' },
                'x-control': ControlType.selectMany,
                dataSource: { source: 'collection', collection: DataType.customer_group, value: 'name', label: 'name' },
              },
            },
          },
          // The regions (business locations) this store serves. Tier pricing,
          // pricing tables and product availability set for a location apply to
          // shoppers here. One location: always that one. Several: the one whose
          // address matches the cart's shipping country/state, else the first.
          // Empty: region pricing and availability do not apply.
          ...BusinessLocationsField('Regions (business locations) this store serves. Prices and availability set for a location apply to shoppers here.'),
          extraInfoDisplay: {
            type: 'string',
            enum: ['tab', 'accordion', 'post', 'none'],
            layoutGroup: 'layout',
            group: 'template',
          },
          showSearch: {
            type: 'boolean',
            group: 'search',
            styling: {
              container: 'w-24',
            },
          },
          showComments: {
            type: 'boolean',
            group: 'search',
            styling: {
              container: 'w-24',
            },
          },
          showShare: {
            type: 'boolean',
            group: 'search',
            styling: {
              container: 'w-24',
            },
          },
          filtersPosition: {
            type: 'string',
            enum: [
              'none',
              'top',
              'left',
              'right',
              'drawer-left',
              'drawer-right',
            ],
            group: 'search',
            default: 'left',
          },
          filters: {
            type: 'array',
            rules: [
              {
                operation: 'equal',
                valueA: '{{filter}}',
                valueB: 'none',
                action: 'hide',
              },
            ],
            items: {
              type: 'object',
              hideLabel: true,
              properties: {
                source: {
                  type: 'string',
                  enum: [
                    'price',
                    'category',
                    'brand',
                    'tags',
                    'rating',
                    'attribute',
                  ],
                  group: 'name',
                },
                name: {
                  type: 'string',
                  group: 'name',
                },
                display: {
                  type: 'string',
                  enum: [
                    'checkbox',
                    'select',
                    'radio',
                    'range-input',
                    'range-slider',
                  ],
                  group: 'display',
                  rules: [
                    {
                      operation: 'equal',
                      valueA: 'attribute',
                      valueB: '{{source}}',
                      action: 'hide',
                    },
                    {
                      operation: 'notEqual',
                      valueA: 'price',
                      valueB: '{{source}}',
                      action: 'set-property',
                      property: [
                        { key: 'enum', value: ['checkbox', 'select', 'radio'] },
                      ],
                    },
                    {
                      operation: 'equal',
                      valueA: 'price',
                      valueB: '{{source}}',
                      action: 'set-property',
                      property: [
                        {
                          key: 'enum',
                          value: [
                            'checkbox',
                            'select',
                            'radio',
                            'range-input',
                            'range-slider',
                          ],
                        },
                      ],
                    },
                  ],
                },
                minIncrement: {
                  type: 'number',
                  group: 'display',
                  default: 100,
                  rules: [
                    {
                      operation: 'notEqual',
                      valueA: 'price',
                      valueB: '{{source}}',
                      action: 'hide',
                    },
                  ],
                },
                attribute: {
                  type: 'string',
                  'x-control': ControlType.selectMany,
                  dataSource: {
                    source: 'collection',
                    collection: DataType.sf_attribute,
                    value: 'name',
                    label: 'name',
                  },
                  rules: [
                    {
                      operation: 'notEqual',
                      valueA: '{{source}}',
                      valueB: 'attribute',
                      action: 'hide',
                    },
                  ],
                },
              },
            },
          },
        },
        layoutGroup: 'store',
      },
      myAccount: {
        type: 'object',
        hideLabel: true,
        properties: {
          layout: {
            type: 'string',
            'x-control': ControlType.selectMany,
            dataSource: {
              source: 'collection',
              collection: DataType.page,
              value: 'name',
              label: 'name',
              filter: { 'data.site': '{{name}}' },
            },
          },
          features: {
            type: 'array',
            'x-control': ControlType.selectMany,
            'x-control-variant': 'chip',
            options: getAccountFeatures(),
            operations: [],
            items: {
              type: 'string',
            },
          },
          preset: {
            type: 'string',
            enum: [
              'default',
              'minimal',
              'modern',
              'elegant',
              'dark',
              'midnight',
            ],
            default: 'default',
          },
        },
        layoutGroup: 'account',
      },
      tracking: {
        type: 'object',
        collapsible: 'open',
        properties: {
          cookies: {
            type: 'array',
            title: 'Cookies',
            description: 'Cookies set on every visit (a page adds its own, or replaces one of the site\'s by name). A value can take part of the page address: {{query.utm_source}}, {{query.gclid}}.',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', title: 'Name' },
                value: { type: 'string', title: 'Value', description: 'Fixed text, or {{query.<name>}} from the page address (not set when that is empty)' },
                days: { type: 'number', title: 'Keep for (days)', default: 30 },
                path: { type: 'string', title: 'Path', default: '/' },
                domain: { type: 'string', title: 'Domain', description: 'Empty = this site only; .example.com = every subdomain' },
                sameSite: { type: 'string', title: 'SameSite', enum: ['Lax', 'Strict', 'None'], default: 'Lax' },
                secure: { type: 'boolean', title: 'Secure (https only)', default: true },
                keepFirst: { type: 'boolean', title: 'Keep the first value', description: 'Only set when the visitor does not have it yet (first touch)', default: false },
                afterConsent: { type: 'boolean', title: 'Only after cookie consent', description: 'Set once the visitor accepts cookies', default: false },
              },
            },
          },
          goals: {
            type: 'array',
            title: 'Goals',
            description: 'What counts as a result on this site, reported to Google Analytics, Tag Manager and the Meta Pixel set here. Sign-up, sign-in, product viewed, add to cart, checkout started, purchase, subscription, invoice payment, event registration or ticket, lead (a form, a support request, a newsletter sign-up) and booking are reported without any setup. Add a row to turn one off, rename it, attach a Google Ads conversion or a value, or to count a page of your own (a thank-you page).',
            items: {
              type: 'object',
              properties: {
                goal: { type: 'string', title: 'Goal', enum: ['sign_up', 'login', 'view_item', 'add_to_cart', 'begin_checkout', 'purchase', 'subscribe', 'invoice_payment', 'event_registration', 'generate_lead', 'book_appointment', 'page'], description: '"page" = a goal of your own: counted when the page below is opened' },
                enabled: { type: 'boolean', title: 'Report it', default: true },
                eventName: { type: 'string', title: 'Event name', description: 'The name sent to analytics. Empty = the goal\'s own name. Required for a page goal, e.g. quote_requested' },
                page: { type: 'string', title: 'Page', description: 'Page goal only: the address that counts, e.g. /thank-you (end with * to include what follows)' },
                adsConversion: { type: 'string', title: 'Google Ads conversion', description: 'Also report this Ads conversion: AW-123456789/AbCdEfGh' },
                value: { type: 'number', title: 'Value', description: 'What one of these is worth, for goals that carry no amount (a lead, a sign-up, a booking)' },
                currency: { type: 'string', title: 'Currency', description: 'For the value above, e.g. USD' },
              },
            },
          },
          pixel: {
            type: 'string',
          },
          googleAnalytic: {
            type: 'string',
          },
          googleTagManager: {
            type: 'string',
            title: 'Google Tag Manager',
            description: 'Container ID (GTM-XXXXXXX). Loads the container on every page; set up GA4, Ads and other tags inside Tag Manager.',
          },
          googleSiteVerification: {
            type: 'string',
          },
          bingSiteVerification: {
            type: 'string',
          },
        },
        layoutGroup: 'social',
      },
      social: {
        type: 'array',
        collapsible: 'close',
        items: {
          type: 'object',
          layout: 'horizontal',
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
            handle: {
              type: 'string',
              group: 'social',
            },
            url: {
              type: 'string',
              group: 'social',
            },
          },
        },
        layoutGroup: 'social',
      },
      comments: {
        type: 'object',
        title: 'Comments',
        description: 'The rules for comments and product reviews on this site',
        layoutGroup: 'comments',
        properties: {
          enabled: { type: 'boolean', default: true, title: 'Comments on posts and pages' },
          reviewsEnabled: { type: 'boolean', default: true, title: 'Product reviews' },
          whoMayComment: {
            type: 'string',
            enum: ['signed_in', 'anyone'],
            default: 'signed_in',
            title: 'Who may comment',
            description: 'signed_in: visitors with an account on this site; anyone: a name and email is enough',
          },
          showWhen: {
            type: 'string',
            enum: ['immediately', 'after_first_approval', 'after_approval'],
            default: 'immediately',
            title: 'When a comment shows',
            description: "immediately; after_first_approval: a person's first comment waits for approval, after that theirs show right away; after_approval: every comment waits — approved by the AI assistant when one is picked (its instructions say what it may approve), else by a person",
          },
          aiAssistant: {
            type: 'string',
            title: 'AI assistant',
            description: "The AI assistant that moderates comments: its own instructions say what it may approve, send for review, mark as spam or hide",
            'x-control': ControlType.selectMany,
            dataSource: {
              source: 'collection',
              collection: DataType.ai_assistant,
              label: 'name',
              value: 'name',
            },
          },
          maxLinks: { type: 'number', default: 2, title: 'Hold a comment with more links than' },
          reportThreshold: { type: 'number', default: 3, title: 'Send for review after this many reports from different people' },
          closeAfterDays: { type: 'number', default: 0, title: 'Close comments this many days after publishing (0 = never)' },
          notify: { type: 'array', items: { type: 'string' }, title: 'Notify', description: 'Who hears about new, held and reported comments (emails of people on the team); empty = the business admins in-app' },
        },
      },
      spanProtectionComment: {
        description: 'Enable Google reCAPTCHA on contact and comment forms',
        type: 'boolean',
        'x-control-variant': 'switch',
        layoutGroup: 'spam',
      },
      spamProtectionUser: {
        description:
          'Enable Google reCAPTCHA on login, create account and password recovery pages',
        type: 'boolean',
        'x-control-variant': 'switch',
        layoutGroup: 'spam',
      },
      devEnvironment: {
        type: 'object',
        hidden: true,
        properties: {},
      },
      hosting: {
        type: 'array',
        hidden: true,
        items: {},
      },
    },
    'x-layout': {
      main: {
        type: 'tab',
        id: 'main',
        items: [
          { id: 'info', title: 'Info' },
          { id: 'settings', title: 'Settings' },
          { id: 'social', title: 'Social & Tracking' },
          { id: 'spam', title: 'Spam Protection' },
          { id: 'store', title: 'Storefront' },
          { id: 'account', title: 'My Account' },
        ],
      },
    },
  } as const;
};

const dd = SiteSchema();
export type SiteModel = FromSchema<typeof dd>;

registerCollection('Site', DataType.site, SiteSchema());

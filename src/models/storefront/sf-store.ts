import { FromSchema } from 'json-schema-to-ts';
import { registerCollection } from '../../default-schema';
import { ControlType, DataType } from '../../types';
import { FileInfoSchema } from '../file-info';
import { AddressSchema } from '../crm/crm-address';

/**
 * A marketplace seller's store on the site. The seller customer is the record's base-model `owner`
 * (and `author`); a team works it through the seller's shared account. One store per seller.
 * Not a brand: brands are the makes products carry (`sf_brand`).
 */
export const SFStoreSchema = () => {
  return {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        title: 'Page address',
        minLength: 2,
        maxLength: 60,
        unique: true,
        pattern: '^[a-z0-9-]*$',
        description: 'The store page address on the site, unique on the site.',
      },
      title: { type: 'string', maxLength: 80, title: 'Store name', description: 'The store’s name as shoppers see it.' },
      description: {
        type: 'string',
        maxLength: 600,
        'x-control-variant': 'textarea',
        description: 'A few words about the store, shown on its card and page.',
      },
      logo: FileInfoSchema(),
      branding: {
        type: 'object',
        collapsible: true,
        description: 'How the store page looks.',
        properties: {
          banner: { ...FileInfoSchema(), description: 'The wide picture across the top of the store page.' },
          tagline: { type: 'string', maxLength: 120, description: 'One line under the store name.' },
          gallery: { type: 'array', maxItems: 12, description: 'Photos of the store, the studio or the work.', items: FileInfoSchema() },
          video: { type: 'string', format: 'uri', description: 'A video link (YouTube, Vimeo) shown on the store page.' },
          colors: {
            type: 'object',
            properties: {
              primary: { type: 'string', 'x-control': ControlType.color, description: 'Buttons, links and highlights.' },
              accent: { type: 'string', 'x-control': ControlType.color, description: 'Badges and secondary highlights.' },
              background: { type: 'string', 'x-control': ControlType.color },
              text: { type: 'string', 'x-control': ControlType.color },
            },
          },
          font: {
            type: 'string',
            enum: ['', 'Inter', 'Lora', 'Playfair Display', 'Montserrat', 'Poppins', 'Merriweather', 'DM Sans', 'Space Grotesk'],
            enumNames: ['The site’s own', 'Inter', 'Lora', 'Playfair Display', 'Montserrat', 'Poppins', 'Merriweather', 'DM Sans', 'Space Grotesk'],
            default: '',
          },
        },
      },
      contact: {
        type: 'object',
        collapsible: true,
        description: 'How shoppers reach the store. Shown on its page.',
        properties: {
          email: { type: 'string', format: 'email' },
          phone: { type: 'string' },
          replies: {
            type: 'string',
            title: 'Usually replies',
            enum: ['', 'hour', 'day', 'days'],
            enumNames: ['Don’t show', 'Within an hour', 'Within a day', 'Within a few days'],
            default: '',
          },
        },
      },
      social: {
        type: 'object',
        collapsible: true,
        description: 'The store’s own accounts.',
        properties: {
          website: { type: 'string', format: 'uri' },
          instagram: { type: 'string' },
          facebook: { type: 'string' },
          tiktok: { type: 'string' },
          x: { type: 'string', title: 'X' },
          youtube: { type: 'string' },
          pinterest: { type: 'string' },
        },
      },
      policies: {
        type: 'object',
        collapsible: true,
        description: 'The store’s own terms, in its words. Shown on its page.',
        properties: {
          shipping: { type: 'string', maxLength: 4000, 'x-control-variant': 'textarea' },
          returns: { type: 'string', maxLength: 4000, 'x-control-variant': 'textarea' },
          customOrders: { type: 'string', maxLength: 2000, 'x-control-variant': 'textarea' },
          privacy: { type: 'string', maxLength: 4000, 'x-control-variant': 'textarea' },
          terms: { type: 'string', maxLength: 4000, 'x-control-variant': 'textarea' },
        },
      },
      faq: {
        type: 'array',
        maxItems: 20,
        items: {
          type: 'object',
          properties: {
            question: { type: 'string', maxLength: 200 },
            answer: { type: 'string', maxLength: 2000, 'x-control-variant': 'textarea' },
          },
        },
      },
      featured: {
        type: 'array',
        maxItems: 12,
        description: 'Products shown first on the store page, in order (product ids).',
        items: { type: 'string' },
      },
      sections: {
        type: 'array',
        maxItems: 20,
        description: 'The store’s own groups of products (e.g. New in, Prints, Gift sets), shown as tabs on its page.',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', maxLength: 40 },
            products: { type: 'array', description: 'Product ids, in order.', items: { type: 'string' } },
          },
        },
      },
      announcement: {
        type: 'object',
        collapsible: true,
        description: 'A short note across the top of the store page.',
        properties: {
          message: { type: 'string', maxLength: 200 },
          link: { type: 'string' },
          until: { type: 'string', format: 'date', description: 'Stops showing after this day.' },
        },
      },
      away: {
        type: 'object',
        collapsible: true,
        description: 'Closed for a while: the store page says so and its products can’t be bought.',
        properties: {
          on: { type: 'boolean' },
          message: { type: 'string', maxLength: 300 },
          until: { type: 'string', format: 'date', title: 'Back on' },
        },
      },
      // Who legally sells: the seller's business account (merchant_customer: legal company name,
      // trade name, tax ID). Empty: they sell as themselves (their legal identity is their KYC).
      legalEntity: {
        type: 'string',
        title: 'Selling as',
        description: 'The business that legally sells. Empty: the seller sells as themselves.',
        'x-control': ControlType.selectMany,
        dataSource: { source: 'collection', collection: DataType.merchant_customer, value: 'sk', label: 'companyName' },
      },
      address: {
        ...AddressSchema(),
        collapsible: true,
        description: 'Where the store’s orders ship from (the label’s return address). Not shown to shoppers.',
      },
    },
    required: ['name'],
  } as const;
};

const ms = SFStoreSchema();
export type SFStoreModel = FromSchema<typeof ms>;

registerCollection('Store', DataType.sf_store, SFStoreSchema());
